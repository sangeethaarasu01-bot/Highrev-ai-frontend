"use client";

import { useParams } from "next/navigation";
import { UserStoryDetailClient } from "@/components/projects/user-story-detail-client";

export default function UserStoryDetailPage() {
  const { projectId, storyId } = useParams<{ projectId: string; storyId: string }>();
  return <UserStoryDetailClient projectId={projectId} storyId={storyId} />;
}
