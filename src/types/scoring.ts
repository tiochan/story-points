export interface ScoringValue {
  value: string | number;
  displayValue: string;
  numericValue: number;
  description?: string;
  examples?: {
    frontend?: string[];
    backend?: string[];
    dataEngineering?: string[];
    devOps?: string[];
    qa?: string[];
    general?: string[];
  };
}

export interface ScoringMethodConfig {
  id: string;
  name: string;
  values: ScoringValue[];
  description: string;
}

export const SCORING_METHODS: Record<string, ScoringMethodConfig> = {
  fibonacci: {
    id: 'fibonacci',
    name: 'Fibonacci',
    description: 'Classic Fibonacci sequence for story points',
    values: [
      {
        value: 1,
        displayValue: '1',
        numericValue: 1,
        description: 'Trivial change, very low risk, no impact outside the current service, typically takes ~0.5 day or less',
        examples: {
          backend: ['Adjusting configuration', 'Updating constants', 'Changing logging level', 'Adding a small flag or environment variable','<a href="https://jira.ets.mpi-internal.com/browse/UC-3221" target="_blank">[UC-3221]</a>Test migrator is working with Unichat - LOCALLY'],
          frontend: ['Fix a typo', 'Update text label', 'Change color value', 'Add CSS class'],
          dataEngineering: ['Update column comment', 'Fix typo in query', 'Change data type', 'Update table alias'],
          devOps: ['Update environment variable', 'Fix config typo', 'Change port number', 'Update documentation'],
          qa: ['Update test data', 'Fix test description', 'Update assertion message', 'Change test timeout'],
          general: ['Update README.md', 'Fix documentation typo', 'Update comment', 'Change variable name']
        }
      },
      {
        value: 2,
        displayValue: '2',
        numericValue: 2,
        description: 'Small, contained task, easy to test and deploy, typically takes ~2 to 3 days',
        examples: {
          backend: ['Adding a new field to a model and exposing it through an existing API', 'Adding a simple validation', 'Updating a query', '<a href="https://jira.ets.mpi-internal.com/browse/UC-3220" target="_blank">[UC-3220]</a>Deploy and setup gdpr-takeout-pumper'],
          frontend: ['Add new button', 'Create simple form field', 'Update component styling', 'Add basic validation'],
          dataEngineering: ['Add new column', 'Update simple transformation', 'Add data validation rule', 'Create basic view'],
          devOps: ['Update deployment script', 'Add environment config', 'Update monitoring alert', 'Add simple health check'],
          qa: ['Add unit test', 'Update test assertion', 'Create test data set', 'Add simple integration test'],
          general: ['Add utility function', 'Update configuration', 'Add simple logging', 'Create basic documentation']
        }
      },
      {
        value: 3,
        displayValue: '3',
        numericValue: 3,
        description: 'Moderate change that touches multiple files or logic areas, but still well-understood, typically takes ~1 week',
        examples: {
          backend: ['Adding a new endpoint', 'adjusting data flow between services', 'extending an existing API with minor refactoring', '<a href="https://jira.ets.mpi-internal.com/browse/UC-3180" target="_blank">[UC-3180]</a>Conversation API Pumper Deployment'],
          frontend: ['Add form validation', 'Create reusable component', 'Implement modal dialog', 'Add responsive design'],
          dataEngineering: ['Create data transformation', 'Add data quality check', 'Build simple ETL job', 'Create materialized view'],
          devOps: ['Configure CI pipeline', 'Set up monitoring', 'Add security scan', 'Configure load balancer'],
          qa: ['Write integration tests', 'Create test automation', 'Add performance test', 'Build test framework'],
          general: ['Add feature flag', 'Implement caching', 'Add audit logging', 'Create API documentation']
        }
      },
      {
        value: 5,
        displayValue: '5',
        numericValue: 5,
        description: 'Complex task requiring coordination or deeper logic changes, potentially involving other services or schema update, can take ~1 sprint',
        examples: {
          backend: ['Designing a new database table', 'implementing a new background job', 'integrating with an external service or queue', '<a href="https://jira.ets.mpi-internal.com/browse/UC-3142" target="_blank">[UC-3142]</a>Fake moderation'],
          frontend: ['Build new page/view', 'Add search functionality', 'Implement authentication UI', 'Create dashboard'],
          dataEngineering: ['Build data pipeline', 'Create data warehouse table', 'Implement streaming job', 'Add data lineage'],
          devOps: ['Container orchestration', 'Infrastructure as code', 'Multi-environment setup', 'Backup/recovery system'],
          qa: ['End-to-end test suite', 'Performance testing setup', 'API testing framework', 'Test data management'],
          general: ['Security implementation', 'Third-party integration', 'Notification system', 'Reporting feature']
        }
      },
      {
        value: 8,
        displayValue: '8',
        numericValue: 8,
        description: 'Large effort spanning multiple components or requiring significant testing or refactoring, can take ~1 month and should ideally be split across sprints',
        examples: {
          backend: ['Introducing a new subsystem', 'refactoring a key service', 'handling complex data migration', '<a href="https://jira.ets.mpi-internal.com/browse/UC-3120" target="_blank">[UC-3120]</a>Counters Deployment'],
          frontend: ['Complex state management', 'Advanced UI interactions', 'Performance optimization', 'Cross-browser compatibility'],
          dataEngineering: ['Real-time analytics', 'Complex data modeling', 'Machine learning pipeline', 'Data governance system'],
          devOps: ['Multi-cloud deployment', 'Advanced monitoring', 'Disaster recovery', 'Security automation'],
          qa: ['Test automation framework', 'Load testing strategy', 'Security testing', 'Cross-platform testing'],
          general: ['System integration', 'Legacy code modernization', 'Compliance implementation', 'Architecture refactoring']
        }
      },
      {
        value: 13,
        displayValue: '13',
        numericValue: 13,
        description: 'Too big or unclear to estimate. Needs discovery, clarification, or architectural discussion before sizing, often takes more than a month',
        examples: {
          backend: ['Epic-level work such as redesigning a service boundary', 'major migration', 'new cross-team integration', '<a href="https://jira.ets.mpi-internal.com/browse/UC-3213" target="_blank">[UC-3213]</a>Adapt MB ACL to Unichat'],
          frontend: ['Complete feature module', 'Design system overhaul', 'Multi-step workflow UI', 'Advanced data visualization'],
          dataEngineering: ['Data lake implementation', 'Complete ETL system', 'Real-time processing', 'Data catalog system'],
          devOps: ['Multi-region deployment', 'Complete CI/CD overhaul', 'Infrastructure migration', 'Security framework'],
          qa: ['Complete test strategy', 'Quality gate system', 'Automated testing pipeline', 'Performance benchmarking'],
          general: ['Feature complete module', 'System integration', 'Compliance framework', 'Major refactoring']
        }
      },
      {
        value: 100,
        displayValue: '100',
        numericValue: 100,
        description: 'Epic-sized task that should be split into smaller stories',
        examples: {
          backend: ['Platform migration', 'Microservices transformation', 'New technology stack', 'System architecture overhaul'],
          frontend: ['Complete application rewrite', 'New framework migration', 'Multi-tenant architecture', 'Complete redesign'],
          dataEngineering: ['Data platform migration', 'Complete data architecture', 'Enterprise data warehouse', 'ML platform build'],
          devOps: ['Cloud migration', 'Infrastructure transformation', 'Complete automation', 'Multi-cloud strategy'],
          qa: ['Quality transformation', 'Test automation overhaul', 'Complete testing strategy', 'Quality platform build'],
          general: ['Product replatforming', 'Technology migration', 'Complete system overhaul', 'Enterprise transformation']
        }
      },
      {
        value: '?',
        displayValue: '?',
        numericValue: -1,
        description: 'Unclear requirements or need more information',
        examples: {
          backend: ['Business logic unclear', 'Integration approach unknown', 'Data structure undefined', 'Performance requirements unclear'],
          frontend: ['UI requirements unclear', 'Design not finalized', 'Browser support unknown', 'Performance targets undefined'],
          dataEngineering: ['Data sources undefined', 'Processing requirements unclear', 'Data quality standards unknown', 'Performance needs unclear'],
          devOps: ['Infrastructure requirements unknown', 'Deployment strategy unclear', 'Security requirements undefined', 'Scalability needs unknown'],
          qa: ['Test scenarios unclear', 'Acceptance criteria missing', 'Testing approach undefined', 'Quality standards unknown'],
          general: ['Requirements unclear', 'Technical approach unknown', 'Dependencies undefined', 'Success criteria missing']
        }
      },
    ],
  },
  tshirt: {
    id: 'tshirt',
    name: 'T-Shirt Sizes',
    description: 'T-shirt sizing for relative estimation',
    values: [
      { value: 'XS', displayValue: 'XS', numericValue: 1 },
      { value: 'S', displayValue: 'S', numericValue: 2 },
      { value: 'M', displayValue: 'M', numericValue: 3 },
      { value: 'L', displayValue: 'L', numericValue: 5 },
      { value: 'XL', displayValue: 'XL', numericValue: 8 },
      { value: 'XXL', displayValue: 'XXL', numericValue: 13 },
      { value: '?', displayValue: '?', numericValue: -1 },
    ],
  },
  powerOfTwo: {
    id: 'powerOfTwo',
    name: 'Power of Two',
    description: 'Powers of two for binary progression',
    values: [
      { value: 1, displayValue: '1', numericValue: 1 },
      { value: 2, displayValue: '2', numericValue: 2 },
      { value: 4, displayValue: '4', numericValue: 4 },
      { value: 8, displayValue: '8', numericValue: 8 },
      { value: 16, displayValue: '16', numericValue: 16 },
      { value: 32, displayValue: '32', numericValue: 32 },
      { value: '?', displayValue: '?', numericValue: -1 },
    ],
  },
};