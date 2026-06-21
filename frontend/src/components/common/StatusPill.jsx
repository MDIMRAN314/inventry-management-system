import { Badge } from "@/components/common/Badge";

const statusTone = {
  CREATED: "success",
  CANCELLED: "neutral",
};

export function StatusPill({ status, className }) {
  return (
    <Badge tone={statusTone[status] ?? "neutral"} className={className}>
      {status ?? "-"}
    </Badge>
  );
}
