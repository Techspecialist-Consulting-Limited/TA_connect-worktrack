"use client";

import { RotateCcw, TriangleAlert } from "lucide-react";
import { useEffect } from "react";
import { EmptyState, Panel } from "@/components/ui/Page";

export default function PageError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <div className="page">
      <Panel>
        <div role="alert">
          <EmptyState title="This page could not be loaded" icon={<TriangleAlert size={22} />} action={<button type="button" className="btn btn-primary" onClick={() => retry()}><RotateCcw size={16} aria-hidden="true" /> Try again</button>}>
            Nothing you saved is affected. Check that the application and its database are running, then try again.
          </EmptyState>
        </div>
      </Panel>
    </div>
  );
}
