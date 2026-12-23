import AuthShell from "../components/AuthShell";
// pages/Login.jsx
import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import {
  FiMail,
  FiLock,
  FiEye,
  FiEyeOff,
  FiLogIn,
  FiAlertCircle,
  FiShield,
  FiTrendingUp,
  FiUsers,
  FiBarChart2,
  FiTruck,
  FiPackage,
  FiGlobe,
} from "react-icons/fi";
import InputText from "../components/ui/InputText";
import Button from "../components/ui/Button";
import CheckBox from "../components/ui/CheckBox";
import logo from "../assets/logo.png";
import { useAuthStore } from "../stores/authStore";
import { getApiError } from "../lib/api";

const Login = () => {
  const [formData, setFormData] = useState({
    email: "",
    password: "",
    rememberMe: false,
  });
  const [errors, setErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [sessionExpired] = useState(()=>{try { const value=sessionStorage.getItem("ot-session-expired");sessionStorage.removeItem("ot-session-expired");return value==="1";}catch{return false;}});
  const navigate = useNavigate();
  const login = useAuthStore((state) => state.login);
  const loading = useAuthStore((state) => state.loading);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  const validate = () => {
    const newErrors = {};
    if (!formData.email) {
      newErrors.email = "Email is required";
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = "Please enter a valid email address";
    }
    if (!formData.password) {
      newErrors.password = "Password is required";
    } else if (formData.password.length < 6) {
      newErrors.password = "Password must be at least 6 characters";
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setErrors({});

    try {
      const data = await login({
        email: formData.email.trim(),
        password: formData.password,
        loginType: "client",
      });
      const nextPath = ["active", "verified"].includes(data.user?.status)
        ? "/"
        : "/profile";
      navigate(nextPath, { replace: true });
    } catch (error) {
      setErrors({ general: getApiError(error) });
    }
  };



  return (
    <AuthShell eyebrow="Client portal" title="Sign in" subtitle="Manage your container bookings and track their status.">
      <div className="space-y-5">
          {sessionExpired && <p role="status" className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">Your session has expired. Sign in again to continue.</p>}
          {/* Error */}
          {errors.general && (
            <div role="alert" className="bg-red-50 border border-red-200 p-3 rounded-lg flex items-start space-x-2">
              <FiAlertCircle className="h-5 w-5 text-red-500 flex-shrink-0 mt-0.5" />
              <p className="text-red-700 text-sm">{errors.general}</p>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <InputText
              label="Email Address"
              name="email"
              type="email"
              autoComplete="username"
              value={formData.email}
              onChange={handleChange}
              error={errors.email}
              placeholder="Enter your email"
              required
              disabled={loading}
              icon={<FiMail className="h-5 w-5 text-gray-400" />}
            />

            <InputText
              label="Password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              value={formData.password}
              onChange={handleChange}
              error={errors.password}
              placeholder="Enter your password"
              required
              disabled={loading}
              icon={<FiLock className="h-5 w-5 text-gray-400" />}
              showPasswordToggle
              onTogglePassword={() => setShowPassword(!showPassword)}
            />

            <div className="flex items-center justify-between">
              <div>
                <CheckBox
                  label="Remember me"
                  name="rememberMe"
                  checked={formData.rememberMe}
                  onChange={handleChange}
                  size="sm"
                />
              </div>
              <Link
                to="/forgot-password"
                className="text-sm text-emerald-500 hover:text-emerald-600 font-medium transition-colors"
              >
                Forgot password?
              </Link>
            </div>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              fullWidth
              loading={loading}
              disabled={loading}
              icon={<FiLogIn className="h-5 w-5" />}
              className="btn-primary"
            >
              Sign In
            </Button>
          </form>

          {/* Register Link */}
          <div className="text-center">
            <p className="text-sm text-gray-600">
              Don't have an account?{" "}
              <Link
                to="/register"
                className="text-emerald-600 hover:text-emerald-700 font-medium transition-colors"
              >
                Create Account
              </Link>
            </p>
          </div>

          <div className="text-center text-xs text-gray-400">
            <p>© {new Date().getFullYear()} One True Logistics Inc. All rights reserved.</p>
            <div className="mt-2 flex items-center justify-center gap-3">
              <Link to="/terms-and-conditions" className="hover:text-emerald-600 hover:underline">Terms</Link>
              <span>•</span>
              <Link to="/privacy-policy" className="hover:text-emerald-600 hover:underline">Privacy</Link>
            </div>
          </div>
      </div>
    </AuthShell>
  );
};

export default Login;
