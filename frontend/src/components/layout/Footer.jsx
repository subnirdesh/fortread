import React from 'react';
import { Link } from 'react-router-dom';
import Logo from '@/components/Logo';

const Footer = () => {
  return (
    <footer className="border-t border-gray-200 bg-white">
      <div className="mx-auto flex max-w-7xl flex-col gap-8 px-4 py-12 sm:px-6 lg:px-8 lg:flex-row lg:items-start lg:justify-between">
        <div className="space-y-4">
          <Logo size="default" />
          <p className="max-w-sm text-sm leading-relaxed text-gray-600">
            The modern reading companion for tracking your books, connecting with readers, and discovering your next favorite story.
          </p>
        </div>

        <div className="grid flex-1 grid-cols-2 gap-8 text-sm text-gray-600 sm:grid-cols-3 lg:pl-12">
          <div className="space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-900">
              Product
            </p>
            <div className="space-y-2">
              <Link to="/" className="block hover:text-[#635BFF] transition-colors">
                Overview
              </Link>
              <a href="#" className="block hover:text-[#635BFF] transition-colors">
                Features
              </a>
              <a href="#" className="block hover:text-[#635BFF] transition-colors">
                Pricing
              </a>
            </div>
          </div>

          <div className="space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-900">
              Community
            </p>
            <div className="space-y-2">
              <a href="#" className="block hover:text-[#635BFF] transition-colors">
                Readers
              </a>
              <a href="#" className="block hover:text-[#635BFF] transition-colors">
                Discussions
              </a>
              <a href="#" className="block hover:text-[#635BFF] transition-colors">
                Support
              </a>
            </div>
          </div>

          <div className="space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-900">
              Legal
            </p>
            <div className="space-y-2">
              <a href="#" className="block hover:text-[#635BFF] transition-colors">
                Privacy
              </a>
              <a href="#" className="block hover:text-[#635BFF] transition-colors">
                Terms
              </a>
              <a href="#" className="block hover:text-[#635BFF] transition-colors">
                Cookies
              </a>
            </div>
          </div>
        </div>
      </div>

      <div className="border-t border-gray-200 bg-gray-50">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 text-xs text-gray-500 sm:px-6 lg:px-8">
          <p>© {new Date().getFullYear()} fortread. All rights reserved.</p>
          <p className="hidden sm:inline">
            Made for readers, by readers.
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
