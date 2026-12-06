document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('registration-form');
  const employment = document.getElementById('employment-status');
  const salaryField = document.getElementById('salary-field');
  const salaryInput = document.getElementById('current-salary');
  const message = document.getElementById('form-message');
  const submitButton = document.getElementById('submit-button');

  const successModal = document.getElementById('success-modal');
  const closeModal = document.getElementById('close-modal');
  const modalOverlay = successModal.querySelector('.modal-overlay');

  document.getElementById('current-year').textContent =
    new Date().getFullYear();

  // Prevent duplicate submissions
  let isSubmitting = false;

  // Employment status and salary field
  employment.addEventListener('change', () => {
    const employed = employment.value === 'Employed';

    salaryField.hidden = !employed;
    salaryInput.required = employed;

    if (!employed) salaryInput.value = '';
  });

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

    // Stop if another submission is already processing
    if (isSubmitting) return;

    isSubmitting = true;

    message.textContent = '';
    message.className = 'message';

    submitButton.disabled = true;
    submitButton.textContent = 'Submitting…';

    try {
      const data = new FormData(form);
      const employmentStatus = data.get('employment_status');

      const payload = {
        name: String(data.get('name')).trim(),
        email: String(data.get('email')).trim().toLowerCase(),
        gender: data.get('gender'),
        age: Number(data.get('age')),
        region: data.get('region'),
        marital_status: data.get('marital_status'),
        occupation: String(data.get('occupation')).trim(),
        social_media:
          String(data.get('social_media') || '').trim() || null,
        employment_status: employmentStatus,
        current_salary:
          employmentStatus === 'Employed'
            ? Number(data.get('current_salary'))
            : null
      };

      // Validate salary
      if (
        employmentStatus === 'Employed' &&
        (!Number.isFinite(payload.current_salary) ||
          payload.current_salary < 0)
      ) {
        throw new Error('Enter a valid current monthly salary.');
      }

      // Get Supabase client
      const client = window.getSupabaseClient();

      // Insert registration
      const { error } = await client
        .from('nigerian_career_registration')
        .insert(payload);

      if (error) throw error;

      // Reset form after successful submission
      form.reset();

      salaryField.hidden = true;
      salaryInput.required = false;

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