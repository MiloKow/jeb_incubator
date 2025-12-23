"use client"

import React from 'react'
import { Button } from '@/components/ui/button'
import { Download } from 'lucide-react'
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem } from '@/components/ui/dropdown-menu'

type ExportDropdownProps = {
  onExportCSV: () => void
  onExportPDF: () => void
  label?: string
  disabled?: boolean
}

export function ExportDropdown({ onExportCSV, onExportPDF, label = 'Export', disabled = false }: ExportDropdownProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          style={{ borderColor: '#C174F2', color: '#C174F2', backgroundColor: 'transparent' }}
          disabled={disabled}
        >
          <Download className="mr-2 h-4 w-4" />
          {label}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-44">
        <DropdownMenuItem onClick={onExportCSV} disabled={disabled}>Export CSV</DropdownMenuItem>
        <DropdownMenuItem onClick={onExportPDF} disabled={disabled}>Export PDF</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export default ExportDropdown
