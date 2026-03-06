'use client'

import React, { createContext, useContext, useState, useCallback, ReactNode } from 'react'

export interface ExcelRow {
  id: string
  'Batch no': string
  'S.NO': string
  [key: string]: string | boolean
  verified: boolean
}

export interface QRData {
  'Batch No': string
  'Container No': string
  timestamp: number
  [key: string]: string | number
}

export interface VerificationContextType {
  uploadedData: ExcelRow[]
  setUploadedData: (data: ExcelRow[]) => void
  verifiedRowIds: Set<string>
  markRowAsVerified: (rowId: string, qrData: QRData) => void
  clearVerification: (rowId: string) => void
  lastScannedQR: QRData | null
  setLastScannedQR: (data: QRData | null) => void
  resetAllData: () => void
  getVerificationStats: () => { total: number; verified: number; unverified: number }
  getRowByBatchAndSNO: (batchNo: string, sno: string) => ExcelRow | undefined
}

const VerificationContext = createContext<VerificationContextType | undefined>(undefined)

export function VerificationProvider({ children }: { children: ReactNode }) {
  const [uploadedData, setUploadedData] = useState<ExcelRow[]>([])
  const [verifiedRowIds, setVerifiedRowIds] = useState<Set<string>>(new Set())
  const [lastScannedQR, setLastScannedQR] = useState<QRData | null>(null)

  const markRowAsVerified = useCallback((rowId: string, qrData: QRData) => {
    setVerifiedRowIds((prev) => new Set(prev).add(rowId))
    setUploadedData((prev) =>
      prev.map((row) => (row.id === rowId ? { ...row, verified: true } : row))
    )
    setLastScannedQR({ ...qrData, timestamp: Date.now() })
  }, [])

  const clearVerification = useCallback((rowId: string) => {
    setVerifiedRowIds((prev) => {
      const next = new Set(prev)
      next.delete(rowId)
      return next
    })
    setUploadedData((prev) =>
      prev.map((row) => (row.id === rowId ? { ...row, verified: false } : row))
    )
  }, [])

  const resetAllData = useCallback(() => {
    setUploadedData([])
    setVerifiedRowIds(new Set())
    setLastScannedQR(null)
  }, [])

  const getVerificationStats = useCallback(() => {
    const total = uploadedData.length
    const verified = verifiedRowIds.size
    const unverified = total - verified
    return { total, verified, unverified }
  }, [uploadedData, verifiedRowIds])

  const getRowByBatchAndSNO = useCallback(
    (batchNo: string, sno: string) => {
      console.log('[v0] getRowByBatchAndSNO called with batchNo:', batchNo, 'sno:', sno)
      console.log('[v0] Available rows:', uploadedData.map(r => ({ 
        id: r.id, 
        'Batch no': r['Batch no'], 
        'S.NO': r['S.NO'] 
      })))
      
      const result = uploadedData.find(
        (row) => {
          const rowBatchNo = row['Batch no']?.toString().trim()
          const rowSNO = row['S.NO']?.toString().trim()
          const isBatchMatch = rowBatchNo === batchNo.trim()
          const isSNOMatch = rowSNO === sno.trim()
          
          console.log('[v0] Comparing row:', { 
            rowBatchNo, 
            rowSNO, 
            isBatchMatch, 
            isSNOMatch,
            scanBatchNo: batchNo.trim(),
            scanSNO: sno.trim()
          })
          
          return isBatchMatch && isSNOMatch
        }
      )
      
      console.log('[v0] getRowByBatchAndSNO result:', result)
      return result
    },
    [uploadedData]
  )

  return (
    <VerificationContext.Provider
      value={{
        uploadedData,
        setUploadedData,
        verifiedRowIds,
        markRowAsVerified,
        clearVerification,
        lastScannedQR,
        setLastScannedQR,
        resetAllData,
        getVerificationStats,
        getRowByBatchAndSNO,
      }}
    >
      {children}
    </VerificationContext.Provider>
  )
}

export function useVerification() {
  const context = useContext(VerificationContext)
  if (!context) {
    throw new Error('useVerification must be used within VerificationProvider')
  }
  return context
}
