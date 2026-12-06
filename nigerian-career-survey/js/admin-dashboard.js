document.addEventListener('DOMContentLoaded', async () => {
  const body = document.getElementById('records-body');
  const mobileRecords = document.getElementById('mobile-records');
  const message = document.getElementById('dashboard-message');
  const search = document.getElementById('search-input');

  let allRecords = [];

  function showMessage(text, success = false) {
    message.textContent = text;
    message.className = success ? 'message success' : 'message';
  }

  let client;

  try {
    client = window.getSupabaseClient();
  } catch (error) {
    showMessage(error.message);
    return;
  }

  // Escape HTML to prevent injected content from being rendered
  function escapeHTML(value) {
    return String(value ?? '').replace(/[&<>"']/g, (character) => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    })[character]);
  }

  // Format income range
  function formatIncomeRange(value) {
    const ranges = {
      '0-200000': '₦0 – ₦200,000',
      '200000-500000': '₦200,000 – ₦500,000',
      '500000-1000000': '₦500,000 – ₦1,000,000',
      '1000000+': '₦1,000,000 and above'
    };

    return ranges[value] || value || '—';
  }

  // Format selected topics as readable comma-separated text
  function formatTopics(value) {
    if (!value) return '—';

    let topics = value;

    // Handle JSON strings
    if (typeof topics === 'string') {
      try {
        const parsed = JSON.parse(topics);

        if (Array.isArray(parsed)) {
          topics = parsed;
        }
      } catch {
        // Keep the original value if it isn't JSON
      }
    }

    // Ensure the value is an array
    if (!Array.isArray(topics)) {
      topics = [topics];
    }

    return topics
      .filter(topic => topic && String(topic).trim())
      .map(topic => String(topic).trim())
      .join(', ') || '—';
  }

  // Format submission date
  function dateLabel(value) {
    if (!value) return '—';

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return '—';

    return date.toLocaleString('en-NG', {
      dateStyle: 'medium',
      timeStyle: 'short'
    });
  }

  // Render records
  function render(records) {
    document.getElementById('total-count').textContent =
      records.length.toLocaleString();

    document.getElementById('female-count').textContent =
      records.filter(record =>
        String(record.gender).toLowerCase() === 'female'
      ).length.toLocaleString();

    document.getElementById('male-count').textContent =
      records.filter(record =>
        String(record.gender).toLowerCase() === 'male'
      ).length.toLocaleString();

    document.getElementById('records-caption').textContent =
      `${records.length} ${records.length === 1 ? 'record' : 'records'} shown`;

    if (!records.length) {
      body.innerHTML = `
        <tr>
          <td colspan="10" class="empty-state">
            No matching submissions found.
          </td>
        </tr>
      `;

      mobileRecords.innerHTML =
        '<p class="empty-state">No matching submissions found.</p>';

      return;
    }

    // Desktop table
    body.innerHTML = records.map(record => `
      <tr>
        <td>${escapeHTML(record.name)}</td>
        <td>${escapeHTML(record.email)}</td>
        <td>${escapeHTML(record.gender)}</td>
        <td>${escapeHTML(record.age)}</td>
        <td>${escapeHTML(record.state)}</td>
        <td>${escapeHTML(record.occupation)}</td>
        <td>${escapeHTML(formatIncomeRange(record.current_salary_range))}</td>
        <td>${escapeHTML(formatTopics(record.interested_topics))}</td>
        <td>
          ${
            record.social_media
              ? `<a href="${escapeHTML(record.social_media)}" target="_blank" rel="noopener noreferrer">View profile</a>`
              : '—'
          }
        </td>
        <td>${escapeHTML(dateLabel(record.created_at))}</td>
      </tr>
    `).join('');

    // Mobile records
    const fields = [
      ['Email', 'email'],
      ['Gender', 'gender'],
      ['Age', 'age'],
      ['State', 'state'],
      ['Occupation', 'occupation'],
      ['Monthly income range', 'current_salary_range'],
      ['Topics of interest', 'interested_topics'],
      ['Social media', 'social_media'],
      ['Submitted', 'created_at']
    ];

    mobileRecords.innerHTML = records.map(record => `
      <article class="mobile-record">
        <h3>${escapeHTML(record.name)}</h3>

        <dl>
          ${fields.map(([label, key]) => {
            let value;

            if (key === 'current_salary_range') {
              value = formatIncomeRange(record[key]);
            } else if (key === 'interested_topics') {
              value = formatTopics(record[key]);
            } else if (key === 'created_at') {
              value = dateLabel(record[key]);
            } else {
              value = record[key] || '—';
            }

            if (key === 'social_media' && record[key]) {
              value = `
                <a href="${escapeHTML(record[key])}"
                   target="_blank"
                   rel="noopener noreferrer">
                  View profile
                </a>
              `;
            } else {
              value = escapeHTML(value);
            }

            return `
              <div>
                <dt>${label}</dt>
                <dd>${value}</dd>
              </div>
            `;
          }).join('')}
        </dl>
      </article>
    `).join('');
  }

  // Load records from Supabase
  async function loadRecords() {
    showMessage('');

    body.innerHTML = `
      <tr>
        <td colspan="10" class="empty-state">Loading records…</td>
      </tr>
    `;

    try {
      const { data, error } = await client
        .from('nigerian_career_registration')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;

      allRecords = data || [];

      applySearch();

    } catch (error) {
      console.error('Could not load survey records:', error);

      showMessage(error.message || 'Could not load records.');

      body.innerHTML = `
        <tr>
          <td colspan="10" class="empty-state">
            Unable to load records.
          </td>
        </tr>
      `;

      mobileRecords.innerHTML =
        '<p class="empty-state">Unable to load records.</p>';
    }
  }

  // Search records
  function applySearch() {
    const term = search.value.trim().toLowerCase();

    const filtered = allRecords.filter(record => {
      const searchableValues = [
        record.name,
        record.email,
        record.gender,
        record.age,
        record.state,
        record.occupation,
        formatIncomeRange(record.current_salary_range),
        formatTopics(record.interested_topics),
        record.social_media
      ];

      return searchableValues.some(value =>
        String(value ?? '').toLowerCase().includes(term)
      );
    });

    render(filtered);
  }

  // Logout
  document.getElementById('logout-button')
    .addEventListener('click', async () => {
      const { error } = await client.auth.signOut();

      if (error) {
        showMessage(error.message);
        return;
      }

      window.location.replace('../admin/login.html');
    });

  // Refresh records
  document.getElementById('refresh-button')
    .addEventListener('click', loadRecords);

  // Search records
  search.addEventListener('input', applySearch);

  // Export PDF
  document.getElementById('export-pdf-button')
    .addEventListener('click', () => {
      if (!allRecords.length) {
        showMessage('There are no records to export.');
        return;
      }

      if (!window.jspdf || !window.jspdf.jsPDF) {
        showMessage(
          'The PDF library could not load. Check your internet connection and refresh.'
        );
        return;
      }

      const { jsPDF } = window.jspdf;

      const doc = new jsPDF({
        orientation: 'landscape',
        unit: 'mm',
        format: 'a3'
      });

      const rows = allRecords.map((record, index) => [
        index + 1,
        record.name || '—',
        record.email || '—',
        record.gender || '—',
        record.age ?? '—',
        record.state || '—',
        record.occupation || '—',
        formatIncomeRange(record.current_salary_range),
        formatTopics(record.interested_topics),
        record.social_media || '—',
        dateLabel(record.created_at)
      ]);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(17);

      doc.text('Nigerian Career Survey', 14, 16);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);

      doc.text(
        `Registration responses | ${allRecords.length} records | Exported ${new Date().toLocaleString('en-NG')}`,
        14,
        23
      );

      doc.autoTable({
        startY: 30,

        head: [[
          'S/N',
          'Name',
          'Email',
          'Gender',
          'Age',
          'State',
          'Occupation',
          'Monthly income range',
          'Topics of interest',
          'Social media',
          'Date submitted'
        ]],

        body: rows,

        theme: 'grid',

        margin: {
          top: 30,
          right: 10,
          bottom: 15,
          left: 10
        },

        styles: {
          font: 'helvetica',
          fontSize: 7,
          cellPadding: 2.3,
          overflow: 'linebreak',
          valign: 'middle',
          lineColor: [222, 228, 237],
          lineWidth: 0.15
        },

        headStyles: {
          fillColor: [20, 36, 61],
          textColor: [255, 255, 255],
          fontStyle: 'bold',
          fontSize: 7.2
        },

        alternateRowStyles: {
          fillColor: [245, 247, 251]
        },

        columnStyles: {
          0: { cellWidth: 10 },
          1: { cellWidth: 30 },
          2: { cellWidth: 39 },
          3: { cellWidth: 14 },
          4: { cellWidth: 10 },
          5: { cellWidth: 20 },
          6: { cellWidth: 32 },
          7: { cellWidth: 29 },
          8: { cellWidth: 45 },
          9: { cellWidth: 25 },
          10: { cellWidth: 32 }
        },

        didDrawPage: () => {
          const pageCount = doc.internal.getNumberOfPages();

          doc.setFontSize(8);
          doc.setTextColor(120);

          doc.text(
            `Nigerian Career Survey | Page ${doc.internal.getCurrentPageInfo().pageNumber} of ${pageCount}`,
            14,
            doc.internal.pageSize.getHeight() - 7
          );
        }
      });

      doc.save(
        `nigerian-career-survey-${new Date().toISOString().slice(0, 10)}.pdf`
      );

      showMessage('PDF export generated.', true);
    });

  // =========================================
  // ADMIN AUTHENTICATION AND AUTHORIZATION
  // =========================================

  try {
    const {
      data: { session },
      error: sessionError
    } = await client.auth.getSession();

    if (sessionError) throw sessionError;

    // No active session: return to login
    if (!session) {
      window.location.replace('login.html');
      return;
    }

    // Check authenticated user's email against admin table
    const { data: admin, error: adminError } = await client
      .from('nigerian_career_registration_admin')
      .select('id, email')
      .eq('email', session.user.email)
      .maybeSingle();

    if (adminError) throw adminError;

    // Authenticated, but not an approved administrator
    if (!admin) {
      await client.auth.signOut();

      window.location.replace('login.html');
      return;
    }

    // Display administrator email
    document.getElementById('admin-email-label').textContent =
      session.user.email;

    // Load records after authorization succeeds
    await loadRecords();

  } catch (error) {
    console.error('Administrator verification failed:', error);

    showMessage(
      error.message || 'Unable to verify administrator access.'
    );

    body.innerHTML = `
      <tr>
        <td colspan="10" class="empty-state">
          Administrator verification failed.
        </td>
      </tr>
    `;

    mobileRecords.innerHTML =
      '<p class="empty-state">Administrator verification failed.</p>';
  }
});






logout-button