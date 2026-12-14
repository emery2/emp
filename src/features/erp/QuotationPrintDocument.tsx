import { PrintableDocument } from '@/components/shared/PrintableDocument'
import { formatCurrency, formatDate } from '@/lib/formatters'
import type { BrandingSettings, OrgSettings } from '@/types'
import type { QuotationRecord } from '@/types/commercial'

export function QuotationPrintDocument({
  quotation,
  branding,
  org,
}: {
  quotation: QuotationRecord
  branding: BrandingSettings
  org: OrgSettings
}) {
  return (
    <PrintableDocument
      branding={branding}
      org={org}
      title={`Quotation ${quotation.number}`}
      subtitle={`Prepared for ${quotation.accountName}`}
      meta={
        <div className="text-right text-xs text-[#6a6d70]">
          <p>
            <span className="font-semibold text-[#32363a]">Date</span>
            <br />
            {formatDate(quotation.createdAt)}
          </p>
          <p className="mt-2">
            <span className="font-semibold text-[#32363a]">Owner</span>
            <br />
            {quotation.ownerName}
          </p>
          <p className="mt-2 capitalize">
            <span className="font-semibold text-[#32363a]">Status</span>
            <br />
            {quotation.status.replaceAll('_', ' ')}
          </p>
        </div>
      }
    >
      <table className="w-full border-collapse text-sm">
        <thead>
          <tr className="border-b-2 border-[#d9d9d9] text-left text-xs uppercase tracking-wide text-[#6a6d70]">
            <th className="py-2 pr-2 font-semibold">SKU</th>
            <th className="py-2 pr-2 font-semibold">Description</th>
            <th className="py-2 pr-2 text-right font-semibold">Qty</th>
            <th className="py-2 pr-2 text-right font-semibold">Unit</th>
            <th className="py-2 text-right font-semibold">Amount</th>
          </tr>
        </thead>
        <tbody>
          {quotation.lines.map((line) => (
            <tr key={line.id} className="border-b border-[#e5e5e5]">
              <td className="py-2.5 pr-2 align-top font-medium">{line.sku}</td>
              <td className="py-2.5 pr-2 align-top">{line.description}</td>
              <td className="py-2.5 pr-2 text-right tabular-nums">
                {line.quantity}
              </td>
              <td className="py-2.5 pr-2 text-right tabular-nums">
                {formatCurrency(line.unitPrice, quotation.currency)}
              </td>
              <td className="py-2.5 text-right tabular-nums">
                {formatCurrency(
                  line.unitPrice * line.quantity,
                  quotation.currency,
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="mt-6 flex justify-end">
        <div className="min-w-[12rem] border-t-2 border-[#32363a] pt-3 text-right">
          <p className="text-xs uppercase tracking-wide text-[#6a6d70]">Total</p>
          <p className="text-xl font-bold tabular-nums">
            {formatCurrency(quotation.total, quotation.currency)}
          </p>
        </div>
      </div>

      <p className="mt-8 text-xs leading-5 text-[#6a6d70]">
        This quotation is generated from EMP using your organization branding
        (logo, primary color, header/footer). Use Print to save as PDF via the
        browser print dialog.
      </p>
    </PrintableDocument>
  )
}
