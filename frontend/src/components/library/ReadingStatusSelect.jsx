import React from 'react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';

const READING_STATUSES = [
  { value: 'WANT_TO_READ', label: 'Want to Read', variant: 'secondary' },
  { value: 'READING', label: 'Currently Reading', variant: 'default' },
  { value: 'COMPLETED', label: 'Completed', variant: 'success' },
  { value: 'ON_HOLD', label: 'On Hold', variant: 'warning' },
  { value: 'DNF', label: 'Did Not Finish', variant: 'destructive' },
];

const ReadingStatusSelect = ({ currentStatus, onStatusChange, disabled }) => {
  return (
    <Select
      value={currentStatus}
      onValueChange={onStatusChange}
      disabled={disabled}
    >
      <SelectTrigger className="w-[200px]">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {READING_STATUSES.map(status => (
          <SelectItem key={status.value} value={status.value}>
            <Badge variant={status.variant} className="bg-white/80 backdrop-blur-sm border border-indigo-100 hover:border-indigo-300 hover:shadow-xl transition-all duration-300">
              {status.label}
            </Badge>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
};

export default ReadingStatusSelect;