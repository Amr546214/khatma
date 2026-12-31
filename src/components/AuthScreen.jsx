import { supabase } from '../lib/supabase.js'

function AuthScreen() {
  const handleLogin = async () => {
    await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: window.location.origin,
      },
    })
  }

  return (
    <div className="auth-screen">
      <div className="auth-card">
        <p className="eyebrow">ختمة للمتوفى</p>
        <h1>ختمة للمتوفى</h1>
        <p className="section-description">
          سجّل الدخول بجوجل للمشاركة في الختمات المرتبطة بحسابك.
        </p>
        <button type="button" className="primary-button auth-button" onClick={handleLogin}>
          تسجيل الدخول بجوجل
        </button>
      </div>
    </div>
  )
}

export default AuthScreen
