document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('registration-form');
  const message = document.getElementById('form-message');
  const submitButton = document.getElementById('submit-button');

  const topicCheckboxes = document.querySelectorAll(
    'input[name="interested_topics"]'
  );

  const topicCount = document.getElementById('topic-count');

  const successModal = document.getElementById('success-modal');
  const closeModal = document.getElementById('close-modal');
  const modalOverlay = successModal.querySelector('.modal-overlay');

  document.getElementById('current-year').textContent =
    new Date().getFullYear();

  let isSubmitting = false;

  // Update selected topic count
  const updateTopicCount = () => {
    const selectedCount = document.querySelectorAll(
      'input[name="interested_topics"]:checked'
    ).length;

    topicCount.textContent =
      `${selectedCount} of 3 minimum selected`;

    topicCount.style.color =
      selectedCount >= 3 ? 'var(--green)' : 'var(--muted)';
  };

  topicCheckboxes.forEach((checkbox) => {
    checkbox.addEventListener('change', updateTopicCount);
  });

  updateTopicCount();

  // Close success modal
  const hideSuccessModal = () => {
    successModal.classList.remove('active');
    successModal.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('modal-open');
  };

  closeModal.addEventListener('click', hideSuccessModal);
  modalOverlay.addEventListener('click', hideSuccessModal);

  document.addEventListener('keydown', (event) => {
    if (
      event.key === 'Escape' &&
      successModal.classList.contains('active')
    ) {
      hideSuccessModal();
    }
  });

  // Registration submission
  form.addEventListener('submit', async (event) => {
    event.preventDefault();

    if (isSubmitting) return;

    message.textContent = '';
    message.className = 'message';

    const data = new FormData(form);
    const interestedTopics = data.getAll('interested_topics');

    // Require at least three selected topics
    if (interestedTopics.length < 3) {
      message.textContent =
        'Please select at least 3 topics that interest you.';

      document.querySelector(
        'input[name="interested_topics"]'
      ).focus();

      return;
    }

    isSubmitting = true;

    submitButton.disabled = true;
    submitButton.textContent = 'Submitting…';

    try {
      const payload = {
        name: String(data.get('name')).trim(),

        email: String(data.get('email'))
          .trim()
          .toLowerCase(),

        gender: data.get('gender'),

        age: Number(data.get('age')),

        state: data.get('state'),

        occupation: String(data.get('occupation')).trim(),

        current_salary_range: data.get('current_salary_range'),

        interested_topics: interestedTopics,

        social_media:
          String(data.get('social_media') || '').trim() || null
      };

      // Get Supabase client
      const client = window.getSupabaseClient();

      // Insert registration
      const { error } = await client
        .from('nigerian_career_registration')
        .insert(payload);

      if (error) throw error;

      // Reset form
      form.reset();
      updateTopicCount();

      // Display success modal
      successModal.classList.add('active');
      successModal.setAttribute('aria-hidden', 'false');
      document.body.classList.add('modal-open');

      closeModal.focus();

    } catch (error) {
      console.error('Registration submission failed:', error);

      message.textContent =
        error.message ||
        'We could not submit your response. Please try again.';

    } finally {
      isSubmitting = false;

      submitButton.disabled = false;

      submitButton.innerHTML =
        'Submit response <span aria-hidden="true">→</span>';
    }
  });
});


