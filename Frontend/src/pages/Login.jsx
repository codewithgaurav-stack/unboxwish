import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import logo from '../assets/logo.jpg';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const Login = () => {
    const { login } = useAuth();
    const navigate = useNavigate();

    const [step, setStep] = useState(1); // 1 = Email & Password, 2 = OTP Form
    const [formData, setFormData] = useState({
        email: '',
        password: '',
    });
    const [otp, setOtp] = useState('');
    const [cooldown, setCooldown] = useState(0);
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState('');
    const [infoMessage, setInfoMessage] = useState('');
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (cooldown <= 0) return;
        const timer = setTimeout(() => setCooldown((prev) => prev - 1), 1000);
        return () => clearTimeout(timer);
    }, [cooldown]);

    const handleChange = (e) => {
        setFormData((prev) => ({
            ...prev,
            [e.target.name]: e.target.value,
        }));
    };

    const getNormalizedPayload = () => ({
        email: formData.email.trim().toLowerCase(),
        password: formData.password,
    });

    // Step 1: Verify Email/Password & Send OTP
    const handleSendOtp = async (e) => {
        e.preventDefault();
        setError('');
        setInfoMessage('');

        const payload = getNormalizedPayload();
        if (!EMAIL_REGEX.test(payload.email) || !payload.password) {
            setError('Please enter a valid email address and password.');
            return;
        }

        setLoading(true);
        try {
            const { data } = await api.post('/auth/login/send-otp', payload);
            setStep(2);
            setCooldown(30);
            setInfoMessage(data.message || 'OTP sent to your email.');
        } catch (err) {
            setError(
                err.response?.data?.message ||
                err.message ||
                'Invalid email or password. Please try again.'
            );
        } finally {
            setLoading(false);
        }
    };

    // Resend OTP
    const handleResendOtp = async () => {
        if (cooldown > 0 || loading) return;
        setError('');
        setInfoMessage('');
        setLoading(true);

        try {
            const payload = getNormalizedPayload();
            const { data } = await api.post('/auth/login/send-otp', payload);
            setCooldown(30);
            setOtp('');
            setInfoMessage(data.message || 'A new OTP has been sent to your email.');
        } catch (err) {
            setError(
                err.response?.data?.message ||
                err.message ||
                'Failed to resend OTP. Please try again.'
            );
        } finally {
            setLoading(false);
        }
    };

    // Step 2: Verify OTP & Login
    const handleVerifyOtp = async (e) => {
        e.preventDefault();
        setError('');
        setInfoMessage('');

        const normalizedEmail = formData.email.trim().toLowerCase();
        const cleanedOtp = otp.trim();
        if (!/^\d{6}$/.test(cleanedOtp)) {
            setError('Please enter a valid 6-digit OTP.');
            return;
        }

        setLoading(true);
        try {
            const { data } = await api.post('/auth/login/verify-otp', {
                email: normalizedEmail,
                otp: cleanedOtp,
            });

            const token = data.token;
            const userData = data.user || {
                _id: data._id,
                name: data.name,
                email: data.email,
            };

            login(userData, token);
            navigate('/dashboard');
        } catch (err) {
            setError(
                err.response?.data?.message ||
                err.message ||
                'Invalid OTP. Please try again.'
            );
        } finally {
            setLoading(false);
        }
    };

    const handleBackToCredentials = () => {
        setStep(1);
        setOtp('');
        setError('');
        setInfoMessage('');
    };

    const displayEmail = formData.email.trim().toLowerCase();

    return (
        <div className="min-h-[calc(100vh-73px)] bg-gray-50 flex items-center justify-center px-4 py-12">
            <div className="w-full max-w-md bg-white border border-gray-200 rounded-2xl p-8 shadow-sm space-y-6">
                <div className="text-center space-y-1.5">
                    <img
                        src={logo}
                        alt="UnboxWish Logo"
                        className="h-12 w-12 rounded-xl object-cover mx-auto mb-2"
                    />
                    <h1 className="text-2xl font-bold text-gray-900">
                        {step === 1 ? 'Welcome Back' : 'Verify Login OTP'}
                    </h1>
                    <p className="text-sm text-gray-500">
                        {step === 1
                            ? 'Sign in to manage your scheduled UnboxWish capsules'
                            : `Enter the 6-digit OTP sent to ${displayEmail}`}
                    </p>
                </div>

                {error && (
                    <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-lg">
                        {error}
                    </div>
                )}

                {infoMessage && !error && (
                    <div className="bg-green-50 border border-green-200 text-green-700 text-sm px-4 py-3 rounded-lg">
                        {infoMessage}
                    </div>
                )}

                {step === 1 ? (
                    <form onSubmit={handleSendOtp} className="space-y-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                Email Address
                            </label>
                            <input
                                type="email"
                                name="email"
                                required
                                autoComplete="email"
                                value={formData.email}
                                onChange={handleChange}
                                placeholder="you@example.com"
                                className="w-full border border-gray-300 rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                Password
                            </label>
                            <div className="relative">
                                <input
                                    type={showPassword ? 'text' : 'password'}
                                    name="password"
                                    required
                                    autoComplete="current-password"
                                    value={formData.password}
                                    onChange={handleChange}
                                    placeholder="••••••••"
                                    className="w-full border border-gray-300 rounded-lg pl-3.5 pr-16 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword((prev) => !prev)}
                                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                                    className="absolute inset-y-0 right-0 px-3 text-xs font-medium text-purple-700 hover:text-purple-800 cursor-pointer"
                                >
                                    {showPassword ? 'Hide' : 'Show'}
                                </button>
                            </div>
                        </div>

                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full bg-purple-600 hover:bg-purple-700 disabled:opacity-60 text-white py-2.5 rounded-lg font-medium text-sm transition cursor-pointer"
                        >
                            {loading ? 'Sending OTP...' : 'Send OTP'}
                        </button>
                    </form>
                ) : (
                    <form onSubmit={handleVerifyOtp} className="space-y-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                6-Digit OTP
                            </label>
                            <input
                                type="text"
                                inputMode="numeric"
                                pattern="\d{6}"
                                maxLength={6}
                                required
                                value={otp}
                                onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                                placeholder="Enter 6-digit code"
                                className="w-full border border-gray-300 rounded-lg px-3.5 py-2.5 text-center text-lg tracking-widest font-semibold focus:outline-none focus:ring-2 focus:ring-purple-500"
                            />
                        </div>

                        <button
                            type="submit"
                            disabled={loading || otp.length !== 6}
                            className="w-full bg-purple-600 hover:bg-purple-700 disabled:opacity-60 text-white py-2.5 rounded-lg font-medium text-sm transition cursor-pointer"
                        >
                            {loading ? 'Verifying...' : 'Verify & Login'}
                        </button>

                        <div className="flex items-center justify-between text-xs pt-1">
                            <button
                                type="button"
                                onClick={handleBackToCredentials}
                                disabled={loading}
                                className="text-gray-600 hover:text-gray-900 disabled:opacity-50 font-medium cursor-pointer"
                            >
                                ← Change Email / Back
                            </button>

                            <button
                                type="button"
                                onClick={handleResendOtp}
                                disabled={cooldown > 0 || loading}
                                className="text-purple-700 hover:text-purple-800 disabled:text-gray-400 font-medium cursor-pointer"
                            >
                                {cooldown > 0 ? `Resend OTP in ${cooldown}s` : 'Resend OTP'}
                            </button>
                        </div>
                    </form>
                )}

                <p className="text-center text-sm text-gray-600">
                    Don&apos;t have an account?{' '}
                    <Link
                        to="/register"
                        className="text-purple-700 font-medium hover:underline"
                    >
                        Create one
                    </Link>
                </p>
            </div>
        </div>
    );
};

export default Login;