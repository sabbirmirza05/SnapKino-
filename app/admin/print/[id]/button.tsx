'use client'
export function PrintButton() {
  return <button onClick={() => window.print()} className="mb-4 underline print:hidden">Print</button>
}
