import React from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import authService from '@/services/authService';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';

const Login = () => {
  const handleGoogleLogin = () => {
    authService.loginWithGoogle();
  };

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Header variant="transparent" />

      <main className="relative flex flex-1 items-center justify-center px-4 py-12 sm:px-6 lg:px-8">
        {/* Subtle background gradient blobs */}
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute -top-40 right-[-10%] h-96 w-96 rounded-full bg-gradient-to-br from-[#635BFF]/10 via-[#7C3AED]/5 to-transparent blur-3xl" />
          <div className="absolute bottom-[-20%] left-[-10%] h-96 w-96 rounded-full bg-gradient-to-br from-[#00D4FF]/10 via-[#635BFF]/5 to-transparent blur-3xl" />
        </div>

        <div className="relative z-10 w-full max-w-md">
          {/* Header */}
          <div className="mb-8 text-center">
            <p className="text-sm font-semibold uppercase tracking-wider text-[#635BFF]">
              Sign in
            </p>
            <h1 className="mt-3 text-3xl font-bold text-gray-900 sm:text-4xl">
              Welcome back
            </h1>
            <p className="mt-2 text-base text-gray-600">
              Sign in to continue your reading journey
            </p>
          </div>

          {/* Card */}
          <Card className="border-gray-200 bg-white p-8 shadow-lg rounded-2xl">
            <div className="space-y-6">
              {/* Google Login Button */}
              <Button
                onClick={handleGoogleLogin}
                className="group flex h-14 w-full items-center justify-center gap-3 rounded-lg bg-gradient-to-r from-[#635BFF] to-[#7C3AED] text-base font-semibold text-white shadow-lg shadow-[#635BFF]/25 hover:shadow-xl hover:shadow-[#635BFF]/40 hover:from-[#5851E6] hover:to-[#6D28D9] transition-all"
              >
                <svg className="h-6 w-6" viewBox="0 0 24 24">
                  <path
                    fill="currentColor"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="currentColor"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    opacity="0.9"
                  />
                  <path
                    fill="currentColor"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                    opacity="0.8"
                  />
                  <path
                    fill="currentColor"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                    opacity="0.85"
                  />
                </svg>
                <span>Continue with Google</span>
              </Button>

              {/* Info Highlights */}
              <div className="space-y-3 text-sm text-gray-600">
                <div className="flex items-center gap-3">
                  <div className="flex h-5 w-5 items-center justify-center rounded-full bg-[#635BFF]/10">
                    <svg className="h-3 w-3 text-[#635BFF]" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <p>Your highlights and library stay private by default</p>
                </div>
                <div className="flex items-center gap-3">
                  <div className="flex h-5 w-5 items-center justify-center rounded-full bg-[#7C3AED]/10">
                    <svg className="h-3 w-3 text-[#7C3AED]" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <p>No spam, no marketing emails — just books</p>
                </div>
                <div className="flex items-center gap-3">
                  <div className="flex h-5 w-5 items-center justify-center rounded-full bg-[#00D4FF]/10">
                    <svg className="h-3 w-3 text-[#00D4FF]" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <p>Log out any time. Your library will be waiting</p>
                </div>
              </div>

              {/* Terms */}
              <div className="pt-4 border-t border-gray-200">
                <p className="text-xs leading-relaxed text-gray-500">
                  By continuing, you agree to our{' '}
                  <a href="/terms" className="text-[#635BFF] hover:text-[#7C3AED] font-medium">
                    Terms of Service
                  </a>{' '}
                  and{' '}
                  <a href="/privacy" className="text-[#635BFF] hover:text-[#7C3AED] font-medium">
                    Privacy Policy
                  </a>
                  .
                </p>
              </div>
            </div>
          </Card>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default Login;