import { BillDetailView } from "@/features/cricsplit/views/bill-detail-view";

export default async function BillDetailPage({
  params,
}: {
  params: Promise<{ billId: string }>;
}) {
  const { billId } = await params;

  return <BillDetailView billId={billId} />;
}
