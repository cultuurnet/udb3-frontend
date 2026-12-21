import type { ReactElement, ReactNode } from 'react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { BookingAvailabilityType } from '@/constants/BookingAvailabilityType';
import type { Values } from '@/types/Values';
import { FormElement } from '@/ui/FormElement';
import { Input } from '@/ui/Input';
import { Select } from '@/ui/Select';
import { cn } from '@/ui/shadcn/utils';
import { Tooltip } from '@/ui/Tooltip';
import { isValidUrl } from '@/utils/isValidInfo';
import { prefixUrlWithHttps } from '@/utils/url';

type BookingAvailabilityValue = Values<typeof BookingAvailabilityType>;

const renderLabel = (label: ReactNode, disabledReason?: string) =>
  disabledReason ? (
    <span className="tw:inline-flex tw:items-center tw:gap-2">
      <span>{label}</span>
      <Tooltip content={disabledReason} />
    </span>
  ) : (
    label
  );

const renderField = (
  field: ReactElement,
  disabledReason?: string,
  className?: string,
) =>
  disabledReason ? (
    <Tooltip content={disabledReason} className={className}>
      {field}
    </Tooltip>
  ) : (
    field
  );

type BookingStatusFieldProps = {
  id: string;
  status: BookingAvailabilityValue;
  disabledReason?: string;
  onChangeStatus: (status: BookingAvailabilityValue) => void;
};

const BookingStatusField = ({
  id,
  status: initialStatus,
  disabledReason,
  onChangeStatus,
}: BookingStatusFieldProps) => {
  const { t } = useTranslation();
  const [status, setStatus] = useState(initialStatus);

  const select = renderField(
    <Select
      className="tw:w-full"
      id={id}
      disabled={!!disabledReason}
      value={status}
      onChange={(e) => {
        const newStatus = e.target.value as BookingAvailabilityValue;
        setStatus(newStatus);
        onChangeStatus(newStatus);
      }}
    >
      <option value={BookingAvailabilityType.AVAILABLE}>
        {t('bookingAvailability.available')}
      </option>
      <option value={BookingAvailabilityType.UNAVAILABLE}>
        {t('bookingAvailability.unavailable')}
      </option>
    </Select>,
    disabledReason,
    'tw:w-full',
  );

  return (
    <FormElement
      id={id}
      label={renderLabel(
        t('create.additionalInformation.booking_info.status'),
        disabledReason,
      )}
      Component={select}
    />
  );
};

type WaitingListUrlFieldProps = {
  id: string;
  waitingListUrl: string;
  disabledReason?: string;
  className?: string;
  onChangeWaitingListUrl: (waitingListUrl: string, onError: () => void) => void;
};

const WaitingListUrlField = ({
  id,
  waitingListUrl: savedWaitingListUrl,
  disabledReason,
  className,
  onChangeWaitingListUrl,
}: WaitingListUrlFieldProps) => {
  const { t } = useTranslation();
  const [waitingListUrl, setWaitingListUrl] = useState(savedWaitingListUrl);
  const [hasInvalidWaitingListUrl, setHasInvalidWaitingListUrl] =
    useState(false);

  const handleWaitingListUrlBlur = () => {
    const trimmedUrl = waitingListUrl.trim();
    const prefixedUrl = trimmedUrl === '' ? '' : prefixUrlWithHttps(trimmedUrl);

    if (prefixedUrl !== '' && !isValidUrl(prefixedUrl)) {
      setHasInvalidWaitingListUrl(true);
      return;
    }

    setHasInvalidWaitingListUrl(false);
    setWaitingListUrl(prefixedUrl);
    if (prefixedUrl === savedWaitingListUrl) return;
    onChangeWaitingListUrl(prefixedUrl, () =>
      setHasInvalidWaitingListUrl(true),
    );
  };

  return (
    <FormElement
      className={className}
      id={id}
      label={renderLabel(
        t('create.additionalInformation.booking_info.waiting_list_url'),
        disabledReason,
      )}
      Component={renderField(
        <Input
          className="tw:max-w-none"
          id={id}
          type="url"
          disabled={!!disabledReason}
          value={waitingListUrl}
          onChange={(e) => setWaitingListUrl(e.target.value)}
          onBlur={handleWaitingListUrlBlur}
        />,
        disabledReason,
        'tw:w-full',
      )}
      error={
        hasInvalidWaitingListUrl &&
        t('create.additionalInformation.booking_info.url_error')
      }
    />
  );
};

const FieldsRow = ({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) => (
  <div
    className={cn(
      'tw:grid tw:grid-cols-1 tw:items-start tw:gap-4 tw:sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]',
      className,
    )}
  >
    {children}
  </div>
);

type BookingAvailabilityFieldsProps = {
  idPrefix: string;
  status: BookingAvailabilityValue;
  waitingListUrl: string;
  disabledReason?: string;
  onChangeStatus: (status: BookingAvailabilityValue) => void;
  onChangeWaitingListUrl: (waitingListUrl: string, onError: () => void) => void;
};

const BookingAvailabilityFields = ({
  idPrefix,
  status,
  waitingListUrl,
  disabledReason,
  onChangeStatus,
  onChangeWaitingListUrl,
}: BookingAvailabilityFieldsProps) => (
  <FieldsRow>
    <WaitingListUrlField
      id={`${idPrefix}-waiting-list-url`}
      waitingListUrl={waitingListUrl}
      disabledReason={disabledReason}
      onChangeWaitingListUrl={onChangeWaitingListUrl}
    />
    <BookingStatusField
      id={`${idPrefix}-status`}
      status={status}
      disabledReason={disabledReason}
      onChangeStatus={onChangeStatus}
    />
  </FieldsRow>
);

export { BookingAvailabilityFields, FieldsRow };
