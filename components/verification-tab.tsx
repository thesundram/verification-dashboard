'use client'

import { useState, useCallback, useMemo } from 'react'
import { useVerification } from '@/lib/verification-context'
import { QRScanner } from '@/components/qr-scanner'
import { QRFormatGuide } from '@/components/qr-format-guide'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { CheckCircle, AlertCircle } from 'lucide-react'
import { parseQRValueFull } from '@/lib/qr-parser'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'

export function VerificationTab() {
  const { uploadedData, markRowAsVerified, getRowByBatchAndSNO } = useVerification()
  const [isScanning, setIsScanning] = useState(false)
  const [scanFeedback, setScanFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null)

  const handleQRScan = useCallback(
    (qrValue: string) => {
      // Parse QR value to extract all data
      const parsedQR = parseQRValueFull(qrValue)

      if (!parsedQR || !parsedQR.parameters) {
        setScanFeedback({
          type: 'error',
          message: 'Invalid QR format. Could not extract data.',
        })
        setTimeout(() => setScanFeedback(null), 4000)
        return
      }

      // Extract batch number and container number from parameters
      // Handle both JSON and delimited formats
      let batchNoValue = 
        parsedQR.batchNo ||
        parsedQR.parameters['Batch No'] || 
        parsedQR.parameters['batch_no'] || 
        parsedQR.parameters['BatchNo'] ||
        parsedQR.parameters['field_1'] || 
        null

      let containerNoValue = 
        parsedQR.containerNo ||
        parsedQR.parameters['Container No'] || 
        parsedQR.parameters['container_no'] || 
        parsedQR.parameters['ContainerNo'] ||
        parsedQR.parameters['field_2'] || 
        null

      if (!batchNoValue) {
        setScanFeedback({
          type: 'error',
          message: 'Could not extract Batch No from QR code.',
        })
        setTimeout(() => setScanFeedback(null), 4000)
        return
      }

      if (!containerNoValue) {
        setScanFeedback({
          type: 'error',
          message: 'Could not extract Container No from QR code.',
        })
        setTimeout(() => setScanFeedback(null), 4000)
        return
      }

      // Clean up the batch number
      const cleanBatchNo = String(batchNoValue)
        .replace(/^["'`]+|["'`]+$/g, '')
        .replace(/^.*["'`]:\s*["'`]?/, '')
        .replace(/["'`].*$/, '')
        .trim()

      // Clean up the container number
      const cleanContainerNo = String(containerNoValue)
        .replace(/^["'`]+|["'`]+$/g, '')
        .replace(/^.*["'`]:\s*["'`]?/, '')
        .replace(/["'`].*$/, '')
        .trim()

      // Extract first 2 digits from container number as S.NO
      const sno = cleanContainerNo.substring(0, 2)

      console.log('[v0] Scanned Batch No:', cleanBatchNo, 'S.NO:', sno)
      console.log('[v0] Looking for row where Batch no =', cleanBatchNo, 'and S.NO =', sno)

      // Find matching row by BOTH Batch No AND S.NO
      const matchingRow = getRowByBatchAndSNO(cleanBatchNo, sno)

      if (matchingRow) {
        console.log('[v0] Match found! Row:', matchingRow)
        markRowAsVerified(matchingRow.id, {
          'Batch No': cleanBatchNo,
          'Container No': cleanContainerNo,
          timestamp: Date.now(),
        })
        setScanFeedback({
          type: 'success',
          message: `Match found! Batch No "${cleanBatchNo}" with S.NO "${sno}" verified.`,
        })
        setTimeout(() => setScanFeedback(null), 4000)
      } else {
        console.log('[v0] No match found')
        setScanFeedback({
          type: 'error',
          message: `No row found matching Batch No "${cleanBatchNo}" and S.NO "${sno}"`,
        })
        setTimeout(() => setScanFeedback(null), 4000)
      }
    },
    [uploadedData, markRowAsVerified, getRowByBatchAndSNO]
  )

  const verifiedRowIds = useMemo(
    () => new Set(uploadedData.filter((r) => r.verified).map((r) => r.id)),
    [uploadedData]
  )

  if (uploadedData.length === 0) {
    return (
      <div className="flex h-96 items-center justify-center rounded-lg border-2 border-dashed border-border bg-card">
        <div className="text-center">
          <AlertCircle className="mx-auto mb-3 h-12 w-12 text-muted-foreground" />
          <p className="text-lg font-semibold text-foreground">No data uploaded yet</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Please upload an Excel file in the Upload tab to begin verification
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="mb-2 text-2xl font-bold text-foreground">Verification</h2>
        <p className="text-muted-foreground">
          Scan QR codes to match against your Excel data. Matched rows will be highlighted green.
        </p>
      </div>

      {scanFeedback && (
        <Alert variant={scanFeedback.type === 'success' ? 'default' : 'destructive'}>
          {scanFeedback.type === 'success' ? (
            <CheckCircle className="h-4 w-4" />
          ) : (
            <AlertCircle className="h-4 w-4" />
          )}
          <AlertDescription>{scanFeedback.message}</AlertDescription>
        </Alert>
      )}

      <div className="flex items-center justify-between rounded-lg bg-secondary p-4">
        <div>
          <p className="text-sm text-muted-foreground">Verified</p>
          <p className="text-2xl font-bold text-foreground">{verifiedRowIds.size}</p>
        </div>
        <div>
          <p className="text-sm text-muted-foreground">Total Rows</p>
          <p className="text-2xl font-bold text-foreground">{uploadedData.length}</p>
        </div>
        <div>
          <p className="text-sm text-muted-foreground">Remaining</p>
          <p className="text-2xl font-bold text-foreground">{uploadedData.length - verifiedRowIds.size}</p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Left Panel: Excel Data Table */}
        <div className="space-y-4">
          <h3 className="text-lg font-semibold text-foreground">Uploaded Data</h3>
          <div className="overflow-x-auto rounded-lg border border-border">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="font-semibold">Row</TableHead>
                  {uploadedData.length > 0 &&
                    Object.keys(uploadedData[0])
                      .filter((k) => k !== 'id' && k !== 'verified')
                      .map((col) => (
                        <TableHead key={col} className="font-semibold">
                          {col}
                        </TableHead>
                      ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {uploadedData.map((row, idx) => (
                  <TableRow
                    key={row.id}
                    className={`transition-colors ${
                      row.verified
                        ? 'bg-success/20 hover:bg-success/30'
                        : 'hover:bg-muted/50'
                    }`}
                  >
                    <TableCell className="font-medium text-muted-foreground">{idx + 1}</TableCell>
                    {Object.keys(row)
                      .filter((k) => k !== 'id' && k !== 'verified')
                      .map((col) => (
                        <TableCell key={`${row.id}-${col}`} className="text-sm">
                          {String(row[col] || '-')}
                        </TableCell>
                      ))}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <p className="text-xs text-muted-foreground">
            {verifiedRowIds.size} of {uploadedData.length} rows verified
          </p>
        </div>

        {/* Right Panel: QR Scanner */}
        <div className="space-y-4">
          <h3 className="text-lg font-semibold text-foreground">QR Code Scanner</h3>
          <QRScanner onScan={handleQRScan} isScanning={isScanning} setIsScanning={setIsScanning} />
          <QRFormatGuide />
        </div>
      </div>
    </div>
  )
}
