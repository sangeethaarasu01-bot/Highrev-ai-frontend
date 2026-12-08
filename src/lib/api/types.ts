export type PublicUser = {
  id: string;
  fullName: string;
  email: string;
  isActive: boolean;
  emailVerified: boolean;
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

export type WorkspaceMemberStatus = "active" | "inactive" | "pending";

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
  | "security_metadata";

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
  | "security_metadata";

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