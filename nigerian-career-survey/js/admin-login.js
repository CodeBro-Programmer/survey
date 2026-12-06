document.addEventListener('DOMContentLoaded', async () => {
  const form = document.getElementById('admin-login-form');
  const message = document.getElementById('login-message');
  const button = document.getElementById('login-button');

  const client = window.getSupabaseClient();

  // Check whether an existing session belongs to an authorized admin
  try {
    const {
      data: { session },
      error: sessionError
    } = await client.auth.getSession();

    if (sessionError) throw sessionError;

    if (session) {
      const { data: admin, error: adminError } = await client
        .from('nigerian_career_registration_admin')
        .select('id')
        .eq('email', session.user.email)
        .maybeSingle();

      if (adminError) throw adminError;

      if (admin) {
        window.location.replace('index.html');
        return;
      }

      // Sign out users who are not authorized administrators
      await client.auth.signOut();
    }
  } catch (error) {
    message.textContent = error.message;
  }

  // Handle admin login
  form.addEventListener('submit', async (event) => {
    event.preventDefault();

    message.textContent = '';
    message.className = 'message';

    button.disabled = true;
    button.textContent = 'Signing in…';

    try {
      const email = document.getElementById('admin-email').value.trim();
      const password = document.getElementById('admin-password').value;

      // Authenticate using Supabase email and password
      const { data, error } = await client.auth.signInWithPassword({
        email,
        password
      });

      if (error) throw error;

      // Check whether the authenticated email exists in the admin table
      const { data: admin, error: adminError } = await client
        .from('nigerian_career_registration_admin')
        .select('id')
        .eq('email', data.user.email)
        .maybeSingle();

      if (adminError) throw adminError;

      if (!admin) {
        await client.auth.signOut();

        throw new Error(
          'This account has not been authorised as a survey administrator.'
        );
      }

      // Authorized admin: redirect to dashboard
      window.location.replace('index.html');

    } catch (error) {
      message.textContent =
        error.message || 'Sign in failed. Check your details and try again.';

    } finally {
      button.disabled = false;
      button.innerHTML = 'Sign in <span aria-hidden="true">→</span>';
    }
  });
});


