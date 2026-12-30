"use client";

import { useParams } from "next/navigation";
import { ProjectDetailClient } from "@/components/projects/project-detail-client";

export default function ProjectDetailPage() {
  const { projectId } = useParams<{ projectId: string }>();
  return <ProjectDetailClient projectId={projectId} />;
}
