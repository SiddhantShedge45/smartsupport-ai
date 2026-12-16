import { Surface, SurfaceHeader } from "@/components/ui/surface";
import type { DepartmentWorkload } from "@/lib/types/dashboard";

export function DepartmentWorkloadOverview({
  departments,
}: {
  departments: DepartmentWorkload[];
}) {
  return (
    <Surface className="h-full">
      <SurfaceHeader
        title="Department workload"
        description="Sample data · active tickets against weekly capacity"
      />
      <ul className="space-y-4 px-5 py-4">
        {departments.map((department) => {
          const active = department.open + department.inProgress;
          const percent = Math.min(
            100,
            Math.round((active / department.capacity) * 100),
          );
          const stretched = percent >= 85;

          return (
            <li key={department.department}>
              <div className="flex items-baseline justify-between gap-3 text-sm">
                <span className="font-medium">{department.department}</span>
                <span className="text-xs text-muted-foreground tabular-nums">
                  {active}/{department.capacity}
                </span>
              </div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
                <div
                  className={
                    stretched
                      ? "h-full rounded-full bg-amber-500"
                      : "h-full rounded-full bg-primary"
                  }
                  style={{ width: `${percent}%` }}
                />
              </div>
              <p className="mt-1.5 text-xs text-muted-foreground">
                {department.open} open · {department.inProgress} in progress
              </p>
            </li>
          );
        })}
      </ul>
    </Surface>
  );
}
