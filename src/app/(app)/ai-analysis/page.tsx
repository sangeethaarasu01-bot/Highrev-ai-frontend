import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default function AiAnalysisPage() {
  return (
    <div className="mx-auto w-full max-w-3xl">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-3">
          <div>
            <CardTitle>AI Analysis</CardTitle>
            <CardDescription>
              Intelligent metadata analysis and recommendations are planned for a future release.
            </CardDescription>
          </div>
          <Badge variant="muted">Coming Soon</Badge>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground">
          This module is not available in Phase 6A.
        </CardContent>
      </Card>
    </div>
  );
}