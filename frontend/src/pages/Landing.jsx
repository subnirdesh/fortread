import React from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { ArrowRight, Search, Target, Users, MessageSquare, BarChart3, Trophy, Sparkles } from 'lucide-react';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';

const Landing = () => {
  return (
    <div className="flex min-h-screen flex-col bg-white overflow-hidden">
      <Header variant="transparent" />

      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden px-4 pb-24 pt-20 sm:px-6 lg:px-8">
          {/* Sophisticated gradient background */}
          <div className="pointer-events-none absolute inset-0">
            <div className="absolute -top-40 right-[-10%] h-[500px] w-[500px] rounded-full bg-gradient-to-br from-indigo-400/20 via-purple-400/15 to-pink-400/10 blur-3xl" />
            <div className="absolute bottom-[-20%] left-[-10%] h-[500px] w-[500px] rounded-full bg-gradient-to-br from-blue-400/20 via-indigo-400/15 to-purple-400/10 blur-3xl" />
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-[400px] w-[400px] rounded-full bg-gradient-to-br from-purple-400/10 via-indigo-400/10 to-blue-400/10 blur-3xl" />
          </div>

          <div className="relative z-10 mx-auto max-w-7xl">
            <div className="mb-8 inline-flex items-center gap-2 rounded-full border border-indigo-200/50 bg-indigo-50/50 px-4 py-1.5 text-xs font-medium text-indigo-700 backdrop-blur-sm">
              <Sparkles className="h-3 w-3 text-indigo-500" />
              Join thousands of readers building their reading journey
            </div>

            <div className="grid gap-12 lg:grid-cols-2 lg:items-center">
              <div className="space-y-8">
                <h1 className="text-5xl font-bold tracking-tight text-gray-900 sm:text-6xl lg:text-7xl">
                  <span className="block">Discover, organize &</span>
                  <span className="block bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 bg-clip-text text-transparent">
                    discuss books
                  </span>
                </h1>

                <p className="max-w-xl text-lg leading-relaxed text-gray-700 sm:text-xl">
                  Your personal reading companion. Track your progress, save your thoughts, and connect with a community of book lovers.
                </p>

                <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                  <Link to="/login">
                    <Button className="group h-12 gap-2 rounded-lg bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 px-8 text-base font-semibold text-white shadow-lg shadow-indigo-500/25 hover:shadow-xl hover:shadow-indigo-500/35 hover:scale-105 transition-all duration-300">
                      Get started free
                      <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                    </Button>
                  </Link>
                  <Button
                    variant="outline"
                    className="h-12 border-2 border-indigo-200 bg-white px-8 text-base font-semibold text-indigo-600 hover:bg-indigo-50 hover:border-indigo-300 transition-all duration-300"
                  >
                    Learn more
                  </Button>
                </div>

                {/* Social proof with sophisticated gradients */}
                <div className="flex items-center gap-6 pt-4">
                  <div className="text-center">
                    <div className="text-3xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">10K+</div>
                    <div className="text-sm text-gray-600">Active Readers</div>
                  </div>
                  <div className="h-12 w-px bg-gradient-to-b from-transparent via-indigo-200 to-transparent" />
                  <div className="text-center">
                    <div className="text-3xl font-bold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">50K+</div>
                    <div className="text-sm text-gray-600">Books Tracked</div>
                  </div>
                  <div className="h-12 w-px bg-gradient-to-b from-transparent via-indigo-200 to-transparent" />
                  <div className="text-center">
                    <div className="text-3xl font-bold bg-gradient-to-r from-indigo-600 to-pink-600 bg-clip-text text-transparent">20+</div>
                    <div className="text-sm text-gray-600">Community Circles</div>
                  </div>
                </div>
              </div>

              {/* Right side preview card */}
              <Card className="relative overflow-hidden border border-indigo-100 bg-gradient-to-br from-white via-indigo-50/20 to-purple-50/20 p-6 shadow-xl">
                <div className="absolute -right-10 top-[-20%] h-40 w-40 rounded-full bg-gradient-to-br from-indigo-300/20 to-purple-300/20 blur-3xl" />
                <div className="absolute -left-10 bottom-[-20%] h-40 w-40 rounded-full bg-gradient-to-br from-purple-300/20 to-pink-300/20 blur-3xl" />
                <CardHeader className="relative space-y-1 p-0 pb-4">
                  <CardTitle className="text-base font-semibold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
                    Your reading dashboard
                  </CardTitle>
                  <CardDescription className="text-sm text-gray-600">
                    A glimpse of what awaits you
                  </CardDescription>
                </CardHeader>
                <CardContent className="relative space-y-3 p-0">
                  {[
                    { title: 'Smart Discovery', desc: 'AI-powered book recommendations', color: 'from-indigo-500 to-purple-500' },
                    { title: 'Progress Tracking', desc: 'Monitor your reading journey', color: 'from-purple-500 to-pink-500' },
                    { title: 'Community Insights', desc: 'Connect with fellow readers', color: 'from-indigo-500 to-pink-500' },
                  ].map((item, idx) => (
                    <div
                      key={item.title}
                      className="group flex items-center justify-between rounded-lg border border-indigo-100 bg-white/80 px-4 py-3 transition-all hover:border-indigo-300 hover:shadow-md hover:scale-[1.02]"
                    >
                      <div>
                        <p className="text-sm font-semibold text-gray-900">{item.title}</p>
                        <p className="text-xs text-gray-600">{item.desc}</p>
                      </div>
                      <div className={`rounded-full p-2 bg-gradient-to-br ${item.color} shadow-sm group-hover:scale-110 transition-transform`}>
                        <ArrowRight className="h-4 w-4 text-white" />
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section className="relative border-y border-indigo-100 bg-gradient-to-b from-white via-indigo-50/20 to-purple-50/20 px-4 py-20 sm:px-6 lg:px-8 overflow-hidden">
          <div className="absolute inset-0 pointer-events-none">
            <div className="absolute top-0 left-1/4 h-64 w-64 rounded-full bg-gradient-to-br from-indigo-200/15 to-purple-200/15 blur-3xl" />
            <div className="absolute bottom-0 right-1/4 h-64 w-64 rounded-full bg-gradient-to-br from-purple-200/15 to-pink-200/15 blur-3xl" />
          </div>

          <div className="relative mx-auto max-w-7xl">
            <div className="mb-12 text-center">
              <p className="text-sm font-semibold uppercase tracking-wider bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
                Features
              </p>
              <h2 className="mt-3 text-3xl font-bold text-gray-900 sm:text-4xl">
                Everything you need to enhance your reading
              </h2>
              <p className="mx-auto mt-4 max-w-2xl text-lg text-gray-700">
                Powerful features designed to make reading more enjoyable and organized
              </p>
            </div>

            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {[
                {
                  icon: Search,
                  title: 'Smart Discovery Engine',
                  body: 'Find your next obsession with AI-powered recommendations that understand your reading DNA. No generic bestsellers—just books that actually match your vibe.',
                  gradient: 'from-indigo-500 to-purple-500',
                  borderGradient: 'from-indigo-200 to-purple-200',
                },
                {
                  icon: Target,
                  title: 'Goal-Oriented Filtering',
                  body: 'Set reading goals and filter your library by mood, genre, length, or whatever criteria matter to you. Your shelf, your rules.',
                  gradient: 'from-purple-500 to-pink-500',
                  borderGradient: 'from-purple-200 to-pink-200',
                },
                {
                  icon: Users,
                  title: 'Community Circle',
                  body: 'Build your reading tribe. Follow readers who share your taste, peek at their shelves, and discover books through people, not algorithms.',
                  gradient: 'from-indigo-500 via-purple-500 to-pink-500',
                  borderGradient: 'from-indigo-200 to-purple-200',
                },
                {
                  icon: MessageSquare,
                  title: 'Discussions with Like-Minded Readers',
                  body: 'Dive deep into book discussions with readers who actually read. Share thoughts, debate themes, and geek out without the noise.',
                  gradient: 'from-purple-500 to-indigo-500',
                  borderGradient: 'from-purple-200 to-indigo-200',
                },
                {
                  icon: BarChart3,
                  title: 'Progress Analytics',
                  body: 'See your reading patterns, genres explored, and reading velocity over time. Data that actually helps you understand your reading habits.',
                  gradient: 'from-indigo-500 to-blue-500',
                  borderGradient: 'from-indigo-200 to-blue-200',
                },
                {
                  icon: Trophy,
                  title: 'Milestones & Daily Streaks',
                  body: 'Track your reading streak, hit milestones, and celebrate the small wins. Because consistency in reading deserves recognition.',
                  gradient: 'from-purple-500 to-pink-500',
                  borderGradient: 'from-purple-200 to-pink-200',
                },
              ].map((card, idx) => {
                const Icon = card.icon;
                return (
                  <Card
                    key={card.title}
                    className="group relative border border-indigo-100 bg-white/90 backdrop-blur-sm transition-all hover:scale-105 hover:shadow-xl overflow-hidden"
                  >
                    <div className={`absolute inset-0 bg-gradient-to-r ${card.borderGradient} opacity-0 group-hover:opacity-30 transition-opacity duration-300 -z-10`} />
                    <div className="relative p-6">
                      <div className={`mb-4 inline-flex h-14 w-14 items-center justify-center rounded-xl bg-gradient-to-br ${card.gradient} shadow-lg group-hover:scale-110 transition-all duration-300`}>
                        <Icon className="h-7 w-7 text-white" />
                      </div>
                      <CardTitle className="text-xl font-bold text-gray-900 mb-2">
                        {card.title}
                      </CardTitle>
                      <p className="text-sm leading-relaxed text-gray-700">
                        {card.body}
                      </p>
                    </div>
                  </Card>
                );
              })}
            </div>
          </div>
        </section>

        {/* Testimonial */}
        <section className="px-4 py-20 sm:px-6 lg:px-8 relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-indigo-50/30 via-purple-50/30 to-pink-50/30" />
          <div className="relative mx-auto max-w-4xl">
            <Card className="border border-indigo-100 bg-gradient-to-br from-white via-indigo-50/20 to-purple-50/20 p-8 shadow-xl backdrop-blur-sm">
              <div className="mb-6">
                <div className="mb-2 text-sm font-semibold uppercase tracking-wider bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
                  Testimonial
                </div>
                <p className="text-xl leading-relaxed text-gray-900 sm:text-2xl">
                  "fortread has completely transformed how I track my reading. The interface is beautiful, the features are exactly what I needed, and the community is amazing."
                </p>
              </div>
              <div className="flex items-center gap-3">
                <div className="h-12 w-12 rounded-full bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 shadow-lg" />
                <div>
                  <div className="font-semibold text-gray-900">Sarah Chen</div>
                  <div className="text-sm text-gray-600">Avid Reader</div>
                </div>
              </div>
            </Card>
          </div>
        </section>

        {/* CTA */}
        <section className="px-4 pb-20 sm:px-6 lg:px-8 relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-indigo-50/20 via-purple-50/20 to-pink-50/20" />
          <div className="relative mx-auto max-w-5xl">
            <Card className="border-0 bg-gradient-to-br from-indigo-600 via-purple-600 to-pink-600 p-12 text-center text-white shadow-2xl relative overflow-hidden">
              <div className="relative z-10">
                <h3 className="text-3xl font-bold sm:text-4xl">
                  Ready to start your reading journey?
                </h3>
                <p className="mx-auto mt-4 max-w-2xl text-lg text-white/95">
                  Join thousands of readers who are already using fortread to enhance their reading experience.
                </p>
                <Link to="/login" className="mt-8 inline-block">
                  <Button className="h-12 rounded-lg bg-white px-8 text-base font-semibold text-indigo-600 shadow-xl hover:bg-gray-50 hover:scale-105 transition-all duration-300">
                    Get started free
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </Link>
              </div>
            </Card>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default Landing;
