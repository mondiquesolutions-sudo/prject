// Development phases (fixed lifecycle used by every project).
export const PHASES = [
  'Project planning and initiation',
  'Requirement analysis',
  'System architecture and design',
  'UI/UX design',
  'Development environment setup',
  'Core application development',
  'Super Admin development',
  'Business module development',
  'Backend and API development',
  'Frontend web development',
  'Mobile application development',
  'Desktop application development',
  'SaaS and subscription management',
  'Software licensing',
  'Payment gateway integration',
  'Third-party API integration',
  'Database management',
  'Security and compliance',
  'Testing and quality assurance',
  'DevOps and deployment',
  'Documentation management',
  'Legal and commercial documentation',
  'Project monitoring and control',
  'Final build and software delivery',
  'Maintenance and support',
].map((name, i) => ({
  id: i + 1,
  code: `Phase ${String(i + 1).padStart(2, '0')}`,
  name,
}));

export const PRIORITIES = ['Critical', 'High', 'Medium', 'Low'];
export const STATUSES = ['Not Started', 'In Progress', 'On Hold', 'Blocked', 'In Review', 'Completed'];
export const TESTING_STATUSES = ['Pending', 'Passed', 'Failed'];
export const APPROVAL_STATUSES = ['Pending', 'Approved', 'Rejected'];
export const DELIVERABLES = ['Source code', 'Build', 'Documentation'];
