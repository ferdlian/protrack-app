import { Link } from "wouter";
import { AlertCircle } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <div className="max-w-md w-full text-center space-y-6">
        <div className="w-20 h-20 bg-destructive/10 text-destructive rounded-3xl flex items-center justify-center mx-auto shadow-sm">
          <AlertCircle className="w-10 h-10" />
        </div>
        <div>
          <h1 className="text-4xl font-bold font-display text-foreground">404</h1>
          <p className="text-lg text-muted-foreground mt-2">Oops! We couldn't find the page you're looking for.</p>
        </div>
        <Link 
          href="/" 
          className="inline-flex items-center justify-center px-6 py-3 bg-primary text-primary-foreground font-semibold rounded-xl hover:bg-primary/90 transition-colors shadow-md"
        >
          Return to Dashboard
        </Link>
      </div>
    </div>
  );
}
