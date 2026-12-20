import { Badge } from "@/components/ui/badge";
import type { ParcelStatus } from "@/types/parcel";

export const parcelStatusColors: Record<ParcelStatus, string> = {
    PENDING: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200',
    PACKED: 'bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-200',
    SHIPPED: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-200',
    DELIVERED: 'bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-200',
    CANCELLED: 'bg-destructive/10 text-destructive dark:bg-destructive/20',
}

export function formatDateTime(date: Date): string {
    if (Number.isNaN(date.getTime())) {
        return '';
    }

    const options: Intl.DateTimeFormatOptions = {
        year: 'numeric',
        month: 'numeric',
        day: 'numeric',
    };

    return date.toLocaleDateString('th-TH', options)
}

export function getParcelStatusBadge(status: ParcelStatus): React.ReactNode {
    return <Badge className={parcelStatusColors[status]}>{status}</Badge>
}
