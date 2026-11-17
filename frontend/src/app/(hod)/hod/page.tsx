const overviewCards = [
  {
    title: 'Students',
    description: 'View student directory across departments.',
    href: '/hod/students',
  },
  {
    title: 'Faculty',
    description: 'Review faculty profiles and departments.',
    href: '/hod/faculty',
  },
  {
    title: 'Classes',
    description: 'Explore classes and academic groups.',
    href: '/hod/classes',
  },
  {
    title: 'Attendance',
    description: 'Review attendance records and summaries.',
    href: '/hod/attendance',
  },
  {
    title: 'Assignments',
    description: 'Inspect assignments and student submissions.',
    href: '/hod/assignments',
  },
  {
    title: 'Examinations',
    description: 'View examination schedules and registrations.',
    href: '/hod/examinations',
  },
  {
    title: 'Results',
    description: 'Review published academic results.',
    href: '/hod/results',
  },
  {
    title: 'Fee Status',
    description: 'View paid and pending fee clearance.',
    href: '/hod/fees',
  },
];

export default function HodDashboardPage() {
  return (
    <div className="space-y-8">
      <section>
        <p className="text-sm font-semibold uppercase tracking-wider text-portal-secondary">
          HOD Workspace
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight">
          Academic Overview
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-gray-600">
          Monitor academic activity across Markaz departments from one
          read-only workspace.
        </p>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {overviewCards.map((card, index) => (
          <a
            key={card.href}
            href={card.href}
            className="group rounded-2xl border border-gray-200 bg-white p-5 transition hover:-translate-y-0.5 hover:border-portal-secondary/50 hover:shadow-md"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                {String(index + 1).padStart(2, '0')}
              </span>
              <span className="text-portal-secondary transition group-hover:translate-x-1">
                →
              </span>
            </div>
            <h2 className="mt-5 text-lg font-bold">{card.title}</h2>
            <p className="mt-2 text-sm leading-6 text-gray-500">
              {card.description}
            </p>
            <p className="mt-5 text-sm font-semibold text-portal-secondary">
              View details
            </p>
          </a>
        ))}
      </section>

      <section className="rounded-2xl border border-portal-secondary/20 bg-portal-secondary/5 p-5 sm:p-6">
        <h2 className="font-bold">Read-only access</h2>
        <p className="mt-2 text-sm leading-6 text-gray-600">
          This portal is designed for academic oversight. Creating or editing
          records, grading assignments, and marking attendance are not
          available to HOD accounts.
        </p>
      </section>
    </div>
  );
}