import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import AuthShell from "../components/AuthShell";
import { api, getApiError } from "../lib/api";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [showPassword,setShowPassword]=useState(false);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [step, setStep] = useState("email");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [resendAt,setResendAt]=useState(0), [seconds,setSeconds]=useState(0);
  useEffect(()=>{if(!resendAt)return;const tick=()=>setSeconds(Math.max(0,Math.ceil((resendAt-Date.now())/1000)));tick();const id=setInterval(tick,1000);return()=>clearInterval(id);},[resendAt]);
  const sendCode = async () => {
    if (busy || (step === "code" && seconds > 0)) return;
    setBusy(true); setError(""); setMessage("");
    try {
      const { data } = await api.post("/auth/forgot-password", { email: email.trim() });
      setMessage(data.message); setStep("code"); setCode(""); setResendAt(Date.now()+60000);
    } catch (err) { setError(getApiError(err)); }
    finally { setBusy(false); }
  };
  const submit = async event => {
    event.preventDefault();
    if (step === "email") return sendCode();
    if (password !== confirmPassword) { setError("Passwords do not match."); return; }
    setBusy(true); setError(""); setMessage("");
    try {
      const { data } = await api.post("/auth/reset-password", { email: email.trim(), code, password, confirmPassword });
      setStep("done"); setMessage(data.message); setPassword(""); setConfirmPassword(""); setCode("");
    } catch (err) { setError(getApiError(err)); }
    finally { setBusy(false); }
  };
  return <AuthShell eyebrow="Account recovery" title={step === "email" ? "Forgot password?" : step === "code" ? "Reset your password" : "Password updated"} subtitle={step === "email" ? "Recover your client account using your registered email address." : step === "code" ? "Enter the emailed verification code and choose a new password." : "Sign in with your new password."}>
    <div className="card space-y-5 p-6">
      {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      {message && <p role="status" className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">{message}</p>}
      {step !== "done" && <form className="space-y-4" onSubmit={submit}>
        <label className="block text-sm font-semibold">Registered email
          <input className="input mt-1 w-full" type="email" autoComplete="email" required maxLength={254} value={email} onChange={e => setEmail(e.target.value)} readOnly={step === "code"} disabled={busy} />
        </label>
        {step === "code" && <>
          <label className="block text-sm font-semibold">8-digit verification code
            <input className="input mt-1 w-full tracking-widest" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{8}" maxLength={8} required value={code} onChange={e => setCode(e.target.value.replace(/\D/g, ""))} disabled={busy} />
          </label>
          <p className="text-xs text-slate-500">The code expires after 10 minutes. You have five verification attempts.</p>
          <label className="block text-sm font-semibold">New password
            <input className="input mt-1 w-full" type={showPassword ? "text" : "password"} autoComplete="new-password" minLength={8} maxLength={72} required value={password} onChange={e => setPassword(e.target.value)} disabled={busy} />
          </label>
          <label className="block text-sm font-semibold">Confirm new password
            <input className="input mt-1 w-full" type={showPassword ? "text" : "password"} autoComplete="new-password" minLength={8} maxLength={72} required value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} disabled={busy} />
          </label>
          <label className="flex items-center gap-2 text-sm text-slate-700"><input type="checkbox" checked={showPassword} onChange={e=>setShowPassword(e.target.checked)}/> Show passwords</label>
        </>}
        <button className="btn-primary w-full" type="submit" disabled={busy}>{busy ? "Processing…" : step === "email" ? "Send verification code" : "Reset password"}</button>
        {step === "code" && <div className="flex flex-wrap justify-between gap-2 text-sm">
          <button className="font-semibold text-emerald-700" type="button" disabled={busy || seconds>0} onClick={sendCode}>{seconds>0 ? `Resend in ${seconds}s` : "Resend code"}</button>
          <button className="text-slate-600" type="button" disabled={busy} onClick={() => { setStep("email"); setResendAt(0);setSeconds(0);setCode(""); setPassword(""); setConfirmPassword(""); setError(""); setMessage(""); }}>Use a different email</button>
        </div>}
      </form>}
      <Link className={step === "done" ? "btn-primary inline-flex w-full justify-center" : "block text-center text-sm font-semibold text-emerald-700"} to="/login">Back to login</Link>
    </div>
  </AuthShell>;
}
