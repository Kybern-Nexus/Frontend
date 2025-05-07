import { useAuth } from '../hooks/useAuth';

const handleSubmit = async (e: React.FormEvent) => {
  e.preventDefault();
  
  // Form validation
  if (!firstName || !lastName || !email || !password) {
    setError('Please fill in all required fields');
    return;
  }
  
  if (password !== confirmPassword) {
    setError('Passwords do not match');
    return;
  }
  
  if (!isPasswordValid) {
    setError('Please use a strong password that meets all requirements');
    return;
  }

  setLoading(true);
  setError('');
  setSuccessMessage('');

  try {
    const res = await signUpUser({
      email,
      password,
      first_name: firstName,
      last_name: lastName,
      phone_number: phoneNumber || undefined,
    });

    setLoading(false);

    if (res.success) {
      setSuccessMessage('Account created successfully! Redirecting to login...');
      // Clear form fields
      setFirstName('');
      setLastName('');
      setEmail('');
      setPhoneNumber('');
      setPassword('');
      setConfirmPassword('');
      
      // Redirect to login after 2 seconds
      setTimeout(() => {
        router.push('/login');
      }, 2000);
    } else {
      setError(res.message || 'Failed to create account. Please try again.');
    }
  } catch (err) {
    setLoading(false);
    setError('An error occurred. Please check your connection and try again.');
    console.error('Signup error:', err);
  }
};

const { logout } = useAuth();

const handleLogout = async () => {
  try {
    await logout();
    // Handle successful logout (e.g., redirect to login page)
  } catch (error) {
    // Handle logout error
  }
};