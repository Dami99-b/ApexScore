import { Shield, Lock, KeyRound, FlaskConical, CheckCircle, DatabaseZap } from "lucide-react";

const securityFeatures = [
  {
    icon: DatabaseZap,
    title: "Row-Level Security",
    description: "Database rules let each account read only its own profile and search history.",
  },
  {
    icon: KeyRound,
    title: "No Stored Passwords",
    description: "Supabase Auth handles sign-in and keeps only a hash of each password.",
  },
  {
    icon: Lock,
    title: "Encrypted in Transit",
    description: "The app, the database and the scoring API are reached over HTTPS only.",
  },
  {
    icon: FlaskConical,
    title: "Synthetic Applicants",
    description: "The scoring server makes up every applicant. No real financial records are used.",
  },
];

const highlights = ["Works without an account", "Demo data stays in your browser", "Source code on GitHub"];

const Security = () => {
  return (
    <section id="security" className="py-24 relative overflow-hidden">
      {/* Background glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-primary/5 rounded-full blur-3xl" />

      <div className="container mx-auto px-4 relative z-10">
        <div className="grid lg:grid-cols-2 gap-16 items-center">
          <div>
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-success/10 border border-success/30 mb-6">
              <Shield className="w-4 h-4 text-success" />
              <span className="text-sm text-success font-medium">Security</span>
            </div>

            <h2 className="font-display text-3xl sm:text-4xl md:text-5xl font-bold mb-6">
              How ApexScore Protects{" "}
              <span className="gradient-text">Your Data</span>
            </h2>

            <p className="text-muted-foreground text-lg mb-8 leading-relaxed">
              ApexScore is a prototype, so it holds as little as possible: your account, your
              search history, and applicants who don't exist.
            </p>

            <div className="flex flex-wrap gap-3 mb-8">
              {highlights.map((highlight) => (
                <div key={highlight} className="flex items-center gap-2 px-4 py-2 rounded-full bg-secondary border border-border">
                  <CheckCircle className="w-4 h-4 text-primary" />
                  <span className="text-sm text-foreground">{highlight}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            {securityFeatures.map((feature) => (
              <div
                key={feature.title}
                className="glass-card p-6 group hover:border-primary/50 transition-all duration-300"
              >
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary/20 to-accent/10 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                  <feature.icon className="w-6 h-6 text-primary" />
                </div>
                <h3 className="font-display text-lg font-semibold text-foreground mb-2">
                  {feature.title}
                </h3>
                <p className="text-sm text-muted-foreground">
                  {feature.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

export default Security;
