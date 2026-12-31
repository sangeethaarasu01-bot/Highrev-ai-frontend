export type PublicUser = {
  id: string;
  fullName: string;
  email: string;
  isActive: boolean;
  emailVerified: boolean;
  pendingEmail?: string;
  canChangePassword: boolean;
  createdAt: string;
  updatedAt: string;
};

export type WorkspaceMembershipSummary = {
  workspaceId: string;
  workspaceName: string;
  workspaceSlug: string;
  workspaceStatus: string;
  role: string;
  membershipStatus: string;
  joinedAt: string;
};

export type PublicWorkspace = {
  id: string;
  name: string;
  slug: string;
  description: string;
  ownerId: string;
  status: string;
  createdAt: string;
  updatedAt: string;
};

export type WorkspaceMemberStatus =
  | "active"
  | "inactive"
  | "pending"
  | "declined"
  | "expired"
  | "revoked";

export type PublicWorkspaceMember = {
  userId: string | null;
  invitationId?: string;
  fullName: string;
  email: string;
  role: string;
  membershipStatus: WorkspaceMemberStatus;
  joinedAt: string | null;
};

export type PublicWorkspaceInvitation = {
  id: string;
  workspaceId: string;
  email: string;
  role: "admin" | "member";
  status: "pending" | "accepted" | "revoked" | "declined" | "expired";
  expiresAt: string;
  invitedBy: string;
  createdAt: string;
  updatedAt: string;
};

export type UserProfile = {
  user: PublicUser;
  workspaces: WorkspaceMembershipSummary[];
};

export type SalesforceConnectionStatus =
  | "active"
  | "expired"
  | "revoked"
  | "error";

export type SalesforceEnvironment = "production" | "sandbox";

export type PublicSalesforceConnection = {
  id: string;
  workspaceId: string;
  connectedBy: string;
  connectedByName?: string;
  salesforceOrgId: string;
  salesforceUserId: string;
  organizationName: string;
  connectionLabel?: string;
  username: string;
  email?: string;
  instanceUrl: string;
  connectionStatus: SalesforceConnectionStatus;
  environment: SalesforceEnvironment;
  tokenExpiresAt?: string;
  lastConnectedAt: string;
  lastValidatedAt?: string;
  statusMessage?: string;
  createdAt: string;
  updatedAt: string;
};

export type MetadataExtractionJobStatus =
  | "pending"
  | "processing"
  | "completed"
  | "failed";

export type MetadataExtractionJobType =
  | "object_metadata"
  | "apex_metadata"
  | "flow_metadata"
  | "security_metadata"
  | "lwc_metadata";

export type PublicExtractionJob = {
  id: string;
  workspaceId: string;
  salesforceConnectionId: string;
  createdBy: string;
  status: MetadataExtractionJobStatus;
  progressPercent: number;
  objectCount: number;
  fieldCount: number;
  relationshipCount: number;
  validationRuleCount: number;
  recordTypeCount: number;
  pageLayoutCount: number;
  jobType: MetadataExtractionJobType;
  apexClassCount: number;
  apexTriggerCount: number;
  flowCount: number;
  flowVersionCount: number;
  flowElementCount: number;
  flowConnectionCount: number;
  profileCount: number;
  permissionSetCount: number;
  permissionSetGroupCount: number;
  grantedObjectPermissionCount: number;
  grantedFieldPermissionCount: number;
  systemPermissionCount: number;
  componentAccessCount: number;
  lwcBundleCount: number;
  lwcResourceCount: number;
  failedComponentCount: number;
  snapshotId?: string;
  errorMessage?: string;
  errorCode?: string;
  retryCount: number;
  maxRetries: number;
  partialFailure: boolean;
  startedAt?: string;
  completedAt?: string;
  failedAt?: string;
  createdAt: string;
  updatedAt: string;
};

export type SnapshotStatus =
  | "processing"
  | "completed"
  | "failed_partial"
  | "failed";

export type SnapshotKind =
  | "object_metadata"
  | "apex_metadata"
  | "flow_metadata"
  | "security_metadata"
  | "lwc_metadata";

export type PublicSnapshot = {
  id: string;
  workspaceId: string;
  salesforceConnectionId: string;
  extractionJobId: string;
  version: number;
  status: SnapshotStatus;
  salesforceApiVersion: string;
  objectCount: number;
  fieldCount: number;
  relationshipCount: number;
  validationRuleCount: number;
  recordTypeCount: number;
  pageLayoutCount: number;
  snapshotKind: SnapshotKind;
  apexClassCount: number;
  apexTriggerCount: number;
  flowCount: number;
  flowVersionCount: number;
  flowElementCount: number;
  flowConnectionCount: number;
  profileCount: number;
  permissionSetCount: number;
  permissionSetGroupCount: number;
  grantedObjectPermissionCount: number;
  grantedFieldPermissionCount: number;
  systemPermissionCount: number;
  componentAccessCount: number;
  lwcBundleCount: number;
  lwcResourceCount: number;
  failedComponentCount: number;
  startedAt: string;
  completedAt?: string;
  errorSummary?: string;
  createdAt: string;
  updatedAt: string;
};

export type Paginated<TKey extends string, TItem> = {
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
} & Record<TKey, TItem[]>;

export type PublicObjectMetadata = {
  id: string;
  workspaceId: string;
  salesforceConnectionId: string;
  extractionJobId: string;
  snapshotId: string;
  apiName: string;
  label: string;
  pluralLabel: string;
  keyPrefix?: string;
  custom: boolean;
  queryable: boolean;
  searchable: boolean;
  createable: boolean;
  updateable: boolean;
  deletable: boolean;
  retrieveable: boolean;
  createdAt: string;
  updatedAt: string;
};

export type PublicFieldMetadata = {
  id: string;
  workspaceId: string;
  salesforceConnectionId: string;
  extractionJobId: string;
  snapshotId: string;
  objectApiName: string;
  apiName: string;
  label: string;
  dataType: string;
  length?: number;
  precision?: number;
  scale?: number;
  required: boolean;
  nullable: boolean;
  unique: boolean;
  externalId: boolean;
  indexed?: boolean;
  defaultValue?: string;
  picklistValues?: string[];
  referenceTargets?: string[];
  relationshipName?: string;
  createdAt: string;
  updatedAt: string;
};

export type RelationshipType =
  | "lookup"
  | "master_detail"
  | "child_relationship";

export type PublicRelationshipMetadata = {
  id: string;
  workspaceId: string;
  salesforceConnectionId: string;
  extractionJobId: string;
  snapshotId: string;
  sourceObject: string;
  sourceField?: string;
  targetObject?: string;
  relationshipType: RelationshipType;
  relationshipName?: string;
  referenceTargets?: string[];
  childObject?: string;
  childField?: string;
  cascadeDelete?: boolean;
  createdAt: string;
  updatedAt: string;
};

export type MetadataArtifactExtractionStatus = "success" | "failed";

export type PublicValidationRuleMetadata = {
  id: string;
  workspaceId: string;
  snapshotId: string;
  objectApiName: string;
  apiName: string;
  fullName: string;
  active: boolean;
  description?: string;
  errorMessage?: string;
  errorDisplayField?: string;
  metadataXmlPreview?: string;
  extractionStatus: MetadataArtifactExtractionStatus;
  extractionError?: string;
  createdAt: string;
  updatedAt: string;
};

export type PublicRecordTypeMetadata = {
  id: string;
  workspaceId: string;
  snapshotId: string;
  objectApiName: string;
  apiName: string;
  fullName: string;
  label?: string;
  active?: boolean;
  description?: string;
  metadataXmlPreview?: string;
  extractionStatus: MetadataArtifactExtractionStatus;
  extractionError?: string;
  createdAt: string;
  updatedAt: string;
};

export type PublicPageLayoutMetadata = {
  id: string;
  workspaceId: string;
  snapshotId: string;
  objectApiName: string;
  apiName: string;
  fullName: string;
  layoutType?: string;
  metadataXmlPreview?: string;
  extractionStatus: MetadataArtifactExtractionStatus;
  extractionError?: string;
  createdAt: string;
  updatedAt: string;
};

export type PublicApexClassMetadata = {
  id: string;
  workspaceId: string;
  salesforceConnectionId: string;
  extractionJobId: string;
  snapshotId: string;
  salesforceId: string;
  name: string;
  namespacePrefix?: string;
  apiVersion?: number;
  status?: string;
  lastModifiedDate?: string;
  sourceCodeLength?: number;
  sourceCodeAvailable: boolean;
  isValid?: boolean;
  createdAt: string;
  updatedAt: string;
};

export type PublicApexTriggerMetadata = {
  id: string;
  workspaceId: string;
  salesforceConnectionId: string;
  extractionJobId: string;
  snapshotId: string;
  salesforceId: string;
  name: string;
  relatedObject?: string;
  namespacePrefix?: string;
  apiVersion?: number;
  status?: string;
  triggerEvents?: string[];
  sourceCodeLength?: number;
  sourceCodeAvailable: boolean;
  createdAt: string;
  updatedAt: string;
};

export type PublicFlowMetadata = {
  id: string;
  workspaceId: string;
  salesforceConnectionId: string;
  extractionJobId: string;
  snapshotId: string;
  apiName: string;
  label?: string;
  description?: string;
  processType?: string;
  status?: string;
  namespacePrefix?: string;
  activeVersionNumber?: number;
  latestVersionNumber?: number;
  triggerObject?: string;
  triggerType?: string;
  createdAt: string;
  updatedAt: string;
};

export type PublicLwcBundleMetadata = {
  id: string;
  workspaceId: string;
  salesforceConnectionId: string;
  extractionJobId: string;
  snapshotId: string;
  developerName: string;
  masterLabel?: string;
  namespacePrefix?: string;
  apiVersion?: number;
  isExposed?: boolean;
  resourceCount?: number;
  createdAt: string;
  updatedAt: string;
};

export type PublicLwcResourceMetadata = {
  id: string;
  workspaceId: string;
  snapshotId: string;
  bundleSalesforceId: string;
  filePath: string;
  format?: string;
  sourcePreview?: string;
  createdAt: string;
  updatedAt: string;
};

export type PublicProfileMetadata = {
  id: string;
  workspaceId: string;
  snapshotId: string;
  name: string;
  label?: string;
  description?: string;
  userLicense?: string;
  tabVisibilities?: { tab: string; visibility: string }[];
  applicationVisibilities?: {
    application: string;
    visible: boolean;
    default: boolean;
  }[];
  apexClassAccesses?: { apexClass: string; enabled: boolean }[];
  pageAccesses?: { apexPage: string; enabled: boolean }[];
  createdAt: string;
  updatedAt: string;
};

export type PublicPermissionSetMetadata = {
  id: string;
  workspaceId: string;
  snapshotId: string;
  apiName: string;
  label?: string;
  description?: string;
  namespacePrefix?: string;
  userLicense?: string;
  permissionSetType?: string;
  createdAt: string;
  updatedAt: string;
};

export type PublicObjectPermissionMetadata = {
  id: string;
  snapshotId: string;
  parentKind: "profile" | "permission_set";
  objectApiName: string;
  canRead: boolean;
  canCreate: boolean;
  canEdit: boolean;
  canDelete: boolean;
  canViewAllRecords?: boolean;
  canModifyAllRecords?: boolean;
  createdAt: string;
  updatedAt: string;
};

export type PublicFieldPermissionMetadata = {
  id: string;
  snapshotId: string;
  parentKind: "profile" | "permission_set";
  objectApiName: string;
  fieldApiName: string;
  readable: boolean;
  editable: boolean;
  createdAt: string;
  updatedAt: string;
};

export type PublicSystemPermissionMetadata = {
  id: string;
  snapshotId: string;
  parentKind: "profile" | "permission_set";
  permissionApiName: string;
  enabled: boolean;
  createdAt: string;
  updatedAt: string;
};

export type PublicComponentAccessMetadata = {
  id: string;
  snapshotId: string;
  parentKind: "profile" | "permission_set";
  componentType: string;
  componentApiName?: string;
  namespacePrefix?: string;
  createdAt: string;
  updatedAt: string;
};

export type AnalysisSeverity =
  | "Critical"
  | "High"
  | "Medium"
  | "Low"
  | "Informational";

export type AnalysisCategory =
  | "Organization Overview"
  | "Metadata Analysis"
  | "Object and Field Analysis"
  | "Apex Code Analysis"
  | "LWC Analysis"
  | "Flow Analysis"
  | "Security Analysis"
  | "Dependency Analysis"
  | "Architecture Analysis"
  | "Technical Debt Analysis"
  | "Risk Identification"
  | "Optimization Recommendations";

export type PublicOrganizationAnalysisJob = {
  id: string;
  workspaceId: string;
  salesforceConnectionId: string;
  status: "pending" | "processing" | "completed" | "failed";
  analysisStatus?: "complete" | "incomplete";
  executiveSummary?: string;
  riskSummary?: string;
  completenessNotes?: string;
  findingCount: number;
  severityCounts: Record<AnalysisSeverity, number>;
  metadataSnapshotRefs: Array<{
    snapshotKind: string;
    snapshotId: string;
    version: number;
    status: string;
  }>;
  modelId?: string;
  errorMessage?: string;
  errorCode?: string;
  startedAt?: string;
  completedAt?: string;
  failedAt?: string;
  createdAt: string;
  updatedAt: string;
};

export type ProjectStatus = "active" | "archived";

export type TaskStatus = "draft" | "testing" | "deployment_package_in_review";

export type PublicTaskUser = {
  id: string;
  fullName: string;
};

export type PublicTaskDocument = {
  id: string;
  originalName: string;
  mimeType: string;
  fileSize: number;
  uploadedAt: string;
};

export type PublicTask = {
  id: string;
  workspaceId: string;
  title: string;
  prompt: string;
  status: TaskStatus;
  statusLabel: string;
  source: string;
  documents: PublicTaskDocument[];
  documentCount: number;
  salesforceConnectionId: string | null;
  organizationName: string | null;
  createdBy: PublicTaskUser;
  updatedBy: PublicTaskUser;
  createdAt: string;
  updatedAt: string;
};

export type TestSuiteLastRunResult = "passed" | "failed" | "partial";

export type PublicTestSuiteUser = {
  id: string;
  fullName: string;
};

export type PublicTestSuiteDocument = {
  id: string;
  originalName: string;
  mimeType: string;
  fileSize: number;
  uploadedAt: string;
};

export type PublicTestSuite = {
  id: string;
  workspaceId: string;
  name: string;
  prompt: string;
  documents: PublicTestSuiteDocument[];
  documentCount: number;
  testCaseCount: number;
  lastRunAt: string | null;
  lastRunResult: TestSuiteLastRunResult | null;
  lastRunResultLabel: string | null;
  createdBy: PublicTestSuiteUser;
  updatedBy: PublicTestSuiteUser;
  createdAt: string;
  updatedAt: string;
};

export type PublicProjectCreator = {
  id: string;
  fullName: string;
};

export type PublicProjectDocument = {
  id: string;
  originalName: string;
  mimeType: string;
  fileSize: number;
  uploadedAt: string;
};

export type PublicProject = {
  id: string;
  workspaceId: string;
  projectName: string;
  projectPrompt: string;
  status: ProjectStatus;
  documents: PublicProjectDocument[];
  documentCount: number;
  createdBy: PublicProjectCreator;
  createdAt: string;
  updatedAt: string;
};

export type ProjectJobStatus =
  | "pending"
  | "processing"
  | "completed"
  | "failed"
  | "completed_with_errors";

export type DocumentExtractionStatus =
  | "pending"
  | "processing"
  | "completed"
  | "failed";

export type PublicDocumentExtraction = {
  id: string;
  projectId: string;
  documentId: string;
  originalName: string;
  status: DocumentExtractionStatus;
  charCount: number;
  errorMessage?: string;
  errorCode?: string;
  startedAt?: string;
  completedAt?: string;
  failedAt?: string;
  updatedAt: string;
};

export type RequirementItem = {
  id: string;
  title: string;
  description: string;
  source?: string;
};

export type SalesforceObjectHint = {
  objectApiName: string;
  fields: string[];
  notes?: string;
};

export type RequirementAnalysisResult = {
  businessRequirements: RequirementItem[];
  functionalRequirements: RequirementItem[];
  nonFunctionalRequirements: RequirementItem[];
  businessRules: RequirementItem[];
  userRoles: string[];
  salesforceObjects: SalesforceObjectHint[];
  integrations: RequirementItem[];
  technicalConstraints: RequirementItem[];
  missingInformation: string[];
  clarificationQuestions: string[];
  assumptions: string[];
};

export type PublicRequirementAnalysisJob = {
  id: string;
  projectId: string;
  status: ProjectJobStatus;
  sourceFingerprint: string;
  salesforceConnectionId?: string;
  modelId?: string;
  provider?: string;
  chunkCount: number;
  result: RequirementAnalysisResult;
  errorMessage?: string;
  errorCode?: string;
  startedAt?: string;
  completedAt?: string;
  failedAt?: string;
  createdAt: string;
  updatedAt: string;
};

export type PublicStoryGenerationJob = {
  id: string;
  projectId: string;
  analysisJobId: string;
  status: ProjectJobStatus;
  sourceFingerprint: string;
  modelId?: string;
  provider?: string;
  storyCount: number;
  errorMessage?: string;
  errorCode?: string;
  startedAt?: string;
  completedAt?: string;
  failedAt?: string;
  createdAt: string;
  updatedAt: string;
};

export type UserStoryPriority = "Critical" | "High" | "Medium" | "Low";
export type UserStoryStatus = "draft" | "approved" | "rejected";

export type PublicUserStory = {
  id: string;
  projectId: string;
  generationJobId?: string;
  analysisJobId?: string;
  storyId: string;
  feature?: string;
  title: string;
  description: string;
  userRole: string;
  statement: string;
  acceptanceCriteria: string[];
  priority: UserStoryPriority;
  relatedRequirements: string[];
  dependencies: string[];
  salesforceComponents: string[];
  assumptions: string[];
  status: UserStoryStatus;
  reviewNote?: string;
  editedAt?: string;
  reviewedAt?: string;
  completedAt?: string;
  createdAt: string;
  updatedAt: string;
};

export type TechnicalDesignStatus = "draft" | "approved" | "rejected";

export type SalesforceComponentType =
  | "standard_object"
  | "custom_object"
  | "existing_field"
  | "new_field"
  | "relationship"
  | "apex_class"
  | "apex_trigger"
  | "record_triggered_flow"
  | "screen_flow"
  | "lwc"
  | "validation_rule"
  | "permission_set"
  | "profile";

export type SalesforceComponentMapping = {
  componentType: SalesforceComponentType;
  apiName: string;
  parentObjectApiName?: string;
  existence: "existing" | "proposed";
  reusable: boolean;
  rationale: string;
};

export type AcceptanceCriterionMapping = {
  criterion: string;
  technicalImplementation: string;
  validationApproach: string;
  unmappedReason?: string;
};

export type TechnicalDesignResult = {
  storyId: string;
  storyTitle: string;
  storyDescription: string;
  acceptanceCriteria: string[];
  components: SalesforceComponentMapping[];
  reusableComponents: string[];
  implementationApproach: {
    summary: string;
    whatNeedsToBeImplemented: string;
    componentsInvolved: string[];
    whyEachComponentIsRequired: string[];
    dependencies: string[];
    executionSequence: string[];
    technicalConsiderations: string[];
    securityConsiderations: string[];
    governorLimitConsiderations: string[];
    potentialRisks: string[];
  };
  acceptanceCriteriaMappings: AcceptanceCriterionMapping[];
  missingInformation: {
    missingSalesforceFields: string[];
    unclearBusinessRules: string[];
    missingPermissions: string[];
    unclearAutomationConditions: string[];
    ambiguousRequirements: string[];
  };
  assumptions: string[];
  inventoryCorrections: string[];
};

export type PublicTechnicalDesignJob = {
  id: string;
  projectId: string;
  status: ProjectJobStatus;
  sourceFingerprint: string;
  salesforceConnectionId?: string;
  userStoryIds: string[];
  forceRegenerate: boolean;
  modelId?: string;
  provider?: string;
  designCount: number;
  errorMessage?: string;
  errorCode?: string;
  startedAt?: string;
  completedAt?: string;
  failedAt?: string;
  createdAt: string;
  updatedAt: string;
};

export type PublicTechnicalDesign = {
  id: string;
  projectId: string;
  userStoryId: string;
  storyId: string;
  jobId: string;
  version: number;
  status: TechnicalDesignStatus;
  sourceFingerprint: string;
  modelId?: string;
  provider?: string;
  result: TechnicalDesignResult;
  reviewNote?: string;
  editedAt?: string;
  reviewedAt?: string;
  createdAt: string;
  updatedAt: string;
};

export type ArtifactAction = "create" | "reuse" | "propose_change";
export type ArtifactReviewStatus = "draft" | "approved" | "rejected";
export type ArtifactCategory = "apex" | "lwc" | "flow" | "metadata";
export type ArtifactKind =
  | "apex_class"
  | "apex_trigger"
  | "apex_test"
  | "apex_meta"
  | "lwc_html"
  | "lwc_js"
  | "lwc_css"
  | "lwc_xml"
  | "flow_xml"
  | "custom_object"
  | "custom_field"
  | "validation_rule"
  | "permission_set";

export type PublicCodeGenerationJob = {
  id: string;
  projectId: string;
  status: ProjectJobStatus;
  sourceFingerprint: string;
  salesforceConnectionId?: string;
  technicalDesignIds: string[];
  forceRegenerate: boolean;
  modelId?: string;
  provider?: string;
  artifactCount: number;
  errorMessage?: string;
  errorCode?: string;
  startedAt?: string;
  completedAt?: string;
  failedAt?: string;
  createdAt: string;
  updatedAt: string;
};

export type PublicGeneratedArtifact = {
  id: string;
  projectId: string;
  userStoryId: string;
  technicalDesignId: string;
  jobId: string;
  storyId: string;
  category: ArtifactCategory;
  kind: ArtifactKind;
  apiName: string;
  parentObjectApiName?: string;
  fileName: string;
  packagePath: string;
  language: "apex" | "javascript" | "html" | "css" | "xml";
  action: ArtifactAction;
  status: ArtifactReviewStatus;
  version: number;
  dependencies: string[];
  notes?: string;
  modelId?: string;
  provider?: string;
  reviewNote?: string;
  editedAt?: string;
  reviewedAt?: string;
  createdAt: string;
  updatedAt: string;
  content?: string;
  originalContent?: string;
};

export type PublicGeneratedArtifactVersion = {
  id: string;
  artifactId: string;
  version: number;
  status: ArtifactReviewStatus;
  action: ArtifactAction;
  packagePath: string;
  content: string;
  originalContent?: string;
  archivedAt: string;
  createdAt: string;
};

export type PublicOrganizationAnalysisFinding = {
  id: string;
  analysisJobId: string;
  title: string;
  description: string;
  category: AnalysisCategory;
  severity: AnalysisSeverity;
  affectedComponent: string;
  componentApiName: string;
  evidence: string;
  technicalExplanation: string;
  recommendation: string;
  impact: string;
  suggestedRemediation: string;
  findingStatus: "open" | "acknowledged" | "resolved";
  createdAt: string;
  updatedAt: string;
};