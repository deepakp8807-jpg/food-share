import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Building2,
  Leaf,
  Lock,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  User,
  UserPlus,
} from 'lucide-react';
import PublicLayout from '../components/layout/PublicLayout';
import FormInput from '../components/ui/FormInput';
import { useAuth } from '../context/AuthContext';
import { getApiErrorMessage } from '../api/axiosClient';

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    role: 'Donor',
    organization: '',
    location: '',
    password: '',
    confirmPassword: '',
  });
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const validate = () => {
    const nextErrors = {};

    if (!formData.name.trim()) {
      nextErrors.name = 'Full name is required.';
    } else if (formData.name.trim().length < 2) {
      nextErrors.name = 'Please enter at least 2 characters.';
    }

    if (!formData.email.trim()) {
      nextErrors.email = 'Email address is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      nextErrors.email = 'Please enter a valid email address.';
    }

    const digitsOnly = formData.phone.replace(/\D/g, '');
    if (!formData.phone.trim()) {
      nextErrors.phone = 'Phone number is required.';
    } else if (digitsOnly.length < 10) {
      nextErrors.phone = 'Enter a valid phone number (at least 10 digits).';
    }

    if (!formData.password) {
      nextErrors.password = 'Password is required.';
    } else if (formData.password.length < 6) {
      nextErrors.password = 'Password must be at least 6 characters.';
    }

    if (!formData.confirmPassword) {
      nextErrors.confirmPassword = 'Please confirm your password.';
    } else if (formData.confirmPassword !== formData.password) {
      nextErrors.confirmPassword = 'Passwords do not match.';
    }

    return nextErrors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationErrors = validate();
    setErrors(validationErrors);
    setApiError('');

    if (Object.keys(validationErrors).length > 0) return;

    setSubmitting(true);
    try {
      await register({
        name: formData.name.trim(),
        email: formData.email.trim(),
        phone: formData.phone.trim(),
        role: formData.role,
        organization: formData.organization.trim(),
        location: formData.location.trim(),
        password: formData.password,
      });
      navigate('/dashboard', { replace: true });
    } catch (error) {
      setApiError(getApiErrorMessage(error, 'Registration failed. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleChange = (field) => (e) => {
    setFormData((prev) => ({ ...prev, [field]: e.target.value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }));
    }
    if (apiError) setApiError('');
  };

  return (
    <PublicLayout>
      <section className="flex min-h-[calc(100vh-14rem)] items-center justify-center px-4 py-12 sm:px-6 lg:px-8">
        <div className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-8 shadow-sm animate-fade-up">
          <div className="text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-600">
              <Leaf className="h-6 w-6" />
            </div>
            <h1 className="mt-4 text-2xl font-bold text-slate-900">
              Create Your Account
            </h1>
            <p className="mt-1.5 text-sm text-slate-500">
              Join donors, volunteers, and community kitchens on FoodShare
            </p>
          </div>

          {apiError && (
            <div
              role="alert"
              className="mt-6 flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"
            >
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
              <p>{apiError}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <FormInput
                id="reg-name"
                label="Full Name"
                required
                icon={User}
                value={formData.name}
                onChange={handleChange('name')}
                placeholder="e.g., Aarav Mehta"
                error={errors.name}
              />

              <FormInput
                id="reg-role"
                label="Account Role"
                required
                as="select"
                icon={ShieldCheck}
                value={formData.role}
                onChange={handleChange('role')}
              >
                <option value="Donor">Donor (Share Food)</option>
                <option value="Receiver">Receiver (NGO / Request Food)</option>
              </FormInput>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <FormInput
                id="reg-email"
                label="Email"
                type="email"
                required
                icon={Mail}
                value={formData.email}
                onChange={handleChange('email')}
                placeholder="you@example.com"
                error={errors.email}
              />

              <FormInput
                id="reg-phone"
                label="Phone Number"
                type="tel"
                required
                icon={Phone}
                value={formData.phone}
                onChange={handleChange('phone')}
                placeholder="+91 98450 11223"
                error={errors.phone}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <FormInput
                id="reg-org"
                label="Organization (Optional)"
                icon={Building2}
                value={formData.organization}
                onChange={handleChange('organization')}
                placeholder="e.g., GreenLeaf Catering"
              />

              <FormInput
                id="reg-location"
                label="City / Area (Optional)"
                icon={MapPin}
                value={formData.location}
                onChange={handleChange('location')}
                placeholder="e.g., Indiranagar, Bengaluru"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <FormInput
                id="reg-password"
                label="Password"
                type="password"
                required
                icon={Lock}
                value={formData.password}
                onChange={handleChange('password')}
                placeholder="Min. 6 characters"
                error={errors.password}
              />

              <FormInput
                id="reg-confirm"
                label="Confirm Password"
                type="password"
                required
                icon={Lock}
                value={formData.confirmPassword}
                onChange={handleChange('confirmPassword')}
                placeholder="Re-enter password"
                error={errors.confirmPassword}
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition-all hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2"
            >
              <UserPlus className="h-4 w-4" />
              {submitting ? 'Creating account...' : 'Register'}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-500">
            Already registered?{' '}
            <Link
              to="/login"
              className="font-semibold text-emerald-600 hover:text-emerald-700"
            >
              Sign in
            </Link>
          </p>
        </div>
      </section>
    </PublicLayout>
  );
}
