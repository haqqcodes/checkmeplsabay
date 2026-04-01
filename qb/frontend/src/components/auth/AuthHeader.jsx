const COPY = {
  login: {
    title: "Login",
    subtitle: "Welcome back. Enter your details to continue.",
  },
  signup: {
    title: "Signup",
    subtitle: "Create an account to save results and manage quizzes.",
  },
};

export default function AuthHeader({ mode }) {
  const content = COPY[mode];

  return (
    <div className="auth-header">
      <h1 className="auth-title">{content.title}</h1>
      <p className="auth-subtitle">{content.subtitle}</p>
    </div>
  );
}