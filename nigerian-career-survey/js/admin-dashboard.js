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

  function escapeHTML(value) {
    return String(value ?? '').replace(/[&<>"']/g, (character) => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    })[character]);
  }

  function money(value) {
    if (value === null || value === undefined || value === '') {
      return '—';
    }

    return new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency: 'NGN',
      maximumFractionDigits: 2
    }).format(Number(value));
  }

  function dateLabel(value) {
    return value
      ? new Date(value).toLocaleString('en-NG', {
          dateStyle: 'medium',
          timeStyle: 'short'
        })
      : '—';
  }

  function render(records) {
    document.getElementById('total-count').textContent =
      records.length.toLocaleString();

    document.getElementById('employed-count').textContent =
      records.filter(record => record.employment_status === 'Employed')
        .length.toLocaleString();

    document.getElementById('unemployed-count').textContent =
      records.filter(record => record.employment_status === 'Unemployed')
        .length.toLocaleString();

    document.getElementById('records-caption').textContent =
      `${records.length} ${records.length === 1 ? 'record' : 'records'} shown`;

    if (!records.length) {
      body.innerHTML =
        '<tr><td colspan="11" class="empty-state">No matching submissions found.</td></tr>';

      mobileRecords.innerHTML =
        '<p class="empty-state">No matching submissions found.</p>';

      return;
    }

    body.innerHTML = records.map(record => `
      <tr>
        <td>${escapeHTML(record.name)}</td>
        <td>${escapeHTML(record.email)}</td>
        <td>${escapeHTML(record.gender)}</td>
        <td>${escapeHTML(record.age)}</td>
        <td>${escapeHTML(record.region)}</td>
        <td>${escapeHTML(record.marital_status)}</td>
        <td>${escapeHTML(record.occupation)}</td>
        <td>${escapeHTML(record.employment_status)}</td>
        <td>${escapeHTML(money(record.current_salary))}</td>
        <td>${escapeHTML(record.social_media || '—')}</td>
        <td>${escapeHTML(dateLabel(record.created_at))}</td>
      </tr>
    `).join('');

    const fields = [
      ['Email', 'email'],
      ['Gender', 'gender'],
      ['Age', 'age'],
      ['Region', 'region'],
      ['Marital status', 'marital_status'],
      ['Occupation', 'occupation'],
      ['Employment', 'employment_status'],
      ['Monthly salary', 'current_salary'],
      ['Social media', 'social_media'],
      ['Submitted', 'created_at']
    ];

    mobileRecords.innerHTML = records.map(record => `
      <article class="mobile-record">
        <h3>${escapeHTML(record.name)}</h3>
        <dl>
          ${fields.map(([label, key]) => {
            const value =
              key === 'current_salary'
                ? money(record[key])
                : key === 'created_at'
                  ? dateLabel(record[key])
                  : (record[key] ?? '—');

            return `
              <div>
                <dt>${label}</dt>
                <dd>${escapeHTML(value)}</dd>
              </div>
            `;
          }).join('')}
        </dl>
      </article>
    `).join('');
  }

  async function loadRecords() {
    showMessage('');

    body.innerHTML =
      '<tr><td colspan="11" class="empty-state">Loading records…</td></tr>';

    try {
      const { data, error } = await client
        .from('nigerian_career_registration')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;


      console.log(data);

      allRecords = data || [];

      applySearch();

    } catch (error) {
      console.error('Could not load survey records:', error);

      showMessage(error.message || 'Could not load records.');

      body.innerHTML =
        '<tr><td colspan="11" class="empty-state">Unable to load records.</td></tr>';

      mobileRecords.innerHTML =
        '<p class="empty-state">Unable to load records.</p>';
    }
  }

  function applySearch() {
    const term = search.value.trim().toLowerCase();

    const filtered = allRecords.filter(record =>
      [
        record.name,
        record.email,
        record.occupation,
        record.region,
        record.employment_status
      ].some(value =>
        String(value ?? '').toLowerCase().includes(term)
      )
    );

    render(filtered);
  }

  // Logout
  document.getElementById('logout-button').addEventListener('click', async () => {
    const { error } = await client.auth.signOut();

    if (error) {
      showMessage(error.message);
      return;
    }

    window.location.replace('login.html');
  });

  // Refresh records
  document.getElementById('refresh-button')
    .addEventListener('click', loadRecords);

  // Search records
  search.addEventListener('input', applySearch);

  // Export PDF
  document.getElementById('export-pdf-button').addEventListener('click', () => {
    if (!allRecords.length) {
      showMessage('There are no records to export.');
      return;
    }

    if (!window.jspdf || !window.jspdf.jsPDF) {
      showMessage('The PDF library could not load. Check your internet connection and refresh.');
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
      record.name,
      record.email,
      record.gender,
      record.age,
      record.region,
      record.marital_status,
      record.occupation,
      record.employment_status,
      record.current_salary === null
        ? '—'
        : money(record.current_salary),
      record.social_media || '—',
      dateLabel(record.created_at)
    ]);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(17);

    doc.text('Nigerian Career Survey', 14, 16);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);

    doc.text(
      `Registration responses  |  ${allRecords.length} records  |  Exported ${new Date().toLocaleString('en-NG')}`,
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
        'Region',
        'Marital status',
        'Occupation',
        'Employment',
        'Monthly salary',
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
        6: { cellWidth: 23 },
        7: { cellWidth: 32 },
        8: { cellWidth: 22 },
        9: { cellWidth: 25 },
        10: { cellWidth: 25 },
        11: { cellWidth: 32 }
      },

      didDrawPage: () => {
        const pageCount = doc.internal.getNumberOfPages();

        doc.setFontSize(8);
        doc.setTextColor(120);

        doc.text(
          `Nigerian Career Survey  •  Page ${doc.internal.getCurrentPageInfo().pageNumber} of ${pageCount}`,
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

    // Check the authenticated user's email against the admin table.
    // The admin table ID is independently generated, so we do not compare IDs.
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

    // Display the authenticated administrator's email
    document.getElementById('admin-email-label').textContent =
      session.user.email;

    // Load survey submissions only after authorization succeeds
    await loadRecords();

  } catch (error) {
    console.error('Administrator verification failed:', error);

    showMessage(
      error.message || 'Unable to verify administrator access.'
    );

    body.innerHTML =
      '<tr><td colspan="11" class="empty-state">Administrator verification failed.</td></tr>';

    mobileRecords.innerHTML =
      '<p class="empty-state">Administrator verification failed.</p>';
  }
});