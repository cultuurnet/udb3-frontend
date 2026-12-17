import { yupResolver } from '@hookform/resolvers/yup';
import { useQueryClient } from '@tanstack/react-query';
import { omit } from 'lodash';
import type { ReactNode } from 'react';
import { useEffect, useRef, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import * as yup from 'yup';

import { BookingAvailabilityType } from '@/constants/BookingAvailabilityType';
import { CalendarType } from '@/constants/CalendarType';
import { UrlLabelType } from '@/constants/UrlLabelType';
import type { SubEventReservationChange } from '@/hooks/api/events';
import {
  useChangeCalendarMutation,
  useChangeSubEventReservationMutation,
} from '@/hooks/api/events';
import { useHolidaysWithToggle } from '@/hooks/api/holidays';
import {
  useAddOfferBookingInfoMutation,
  useGetOfferByIdQuery,
} from '@/hooks/api/offers';
import type { BookingAvailability, Offer, SubEvent } from '@/types/Offer';
import type { Values } from '@/types/Values';
import { Alert } from '@/ui/Alert';
import type { BoxProps } from '@/ui/Box';
import { Box } from '@/ui/Box';
import { DatePeriodPicker } from '@/ui/DatePeriodPicker';
import { FormElement } from '@/ui/FormElement';
import { getInlineProps, Inline } from '@/ui/Inline';
import { Input } from '@/ui/Input';
import { Modal, ModalSizes, ModalVariants } from '@/ui/Modal';
import { RadioButtonGroup, RadioButtonVariants } from '@/ui/RadioButtonGroup';
import { Select } from '@/ui/Select';
import { cn } from '@/ui/shadcn/utils';
import { getStackProps, Stack, StackProps } from '@/ui/Stack';
import { SwitchVariants } from '@/ui/Switch';
import { SwitchWithLabel } from '@/ui/SwitchWithLabel';
import { Text } from '@/ui/Text';
import { colors } from '@/ui/theme';
import { TimeSpanPicker } from '@/ui/TimeSpanPicker';
import { formatDateToISO } from '@/utils/formatDateToISO';
import { formatPeriod } from '@/utils/formatPeriod';
import { isTicketmaticUrl } from '@/utils/isTicketmaticUrl';
import { isValidEmail, isValidPhone, isValidUrl } from '@/utils/isValidInfo';
import { prefixUrlWithHttps } from '@/utils/url';

import { TabContentProps, ValidationStatus } from './AdditionalInformationStep';
import {
  BookingAvailabilityFields,
  BookingStatusField,
  renderLabel,
  WaitingListUrlField,
} from './BookingAvailabilityFields';

const schema = yup
  .object({
    availabilityEnds: yup.string(),
    availabilityStarts: yup.string(),
    email: yup
      .string()
      .test(`email-is-not-valid`, 'email is not valid', isValidEmail),
    phone: yup
      .string()
      .test(`phone-is-not-valid`, 'phone is not valid', isValidPhone),
    url: yup.string(),
  })
  .required();

type FormData = yup.InferType<typeof schema>;

const urlLabelTranslationString =
  'create.additionalInformation.booking_info.url_type_labels';

const SUBTITLE_COLOR = colors.primary;

const ContactInfoType = {
  EMAIL: 'email',
  PHONE: 'phone',
  URL: 'url',
} as const;

type BookingInfo = {
  email?: string;
  phone?: string;
  url?: string;
  urlLabel?: {
    de: string;
    en: string;
    fr: string;
    nl: string;
  };
  availabilityStarts?: string;
  availabilityEnds?: string;
};

const DEFAULT_URL_LABEL = UrlLabelType.RESERVE;

const getUrlLabelType = (
  englishUrlLabel: string | undefined,
): Values<typeof UrlLabelType> => {
  if (!englishUrlLabel) return DEFAULT_URL_LABEL;

  if (englishUrlLabel.toLowerCase().includes(UrlLabelType.AVAILABILITY))
    return UrlLabelType.AVAILABILITY;

  if (englishUrlLabel.toLowerCase().includes(UrlLabelType.BUY))
    return UrlLabelType.BUY;

  if (englishUrlLabel.toLowerCase().includes(UrlLabelType.SUBSCRIBE))
    return UrlLabelType.SUBSCRIBE;

  if (englishUrlLabel.toLowerCase().includes(UrlLabelType.RESERVE))
    return UrlLabelType.RESERVE;

  return DEFAULT_URL_LABEL;
};

type ReservationPeriodProps = StackProps & {
  availabilityStarts: string;
  availabilityEnds: string;
  handleDelete: () => void;
  handlePeriodChange: (
    availabilityEnds: Date,
    availabilityStarts: Date,
  ) => void;
  isDatePickerVisible: boolean;
  setIsDatePickerVisible: (isVisible: boolean) => void;
};

const ReservationPeriod = ({
  availabilityEnds,
  availabilityStarts,
  handleDelete,
  handlePeriodChange,
  isDatePickerVisible,
  setIsDatePickerVisible,
  ...props
}: ReservationPeriodProps) => {
  const { t } = useTranslation();

  const [startDate, setStartDate] = useState(new Date());
  const { apiHolidays, onShowHolidaysChange } = useHolidaysWithToggle();
  const [endDate, setEndDate] = useState(new Date());
  const [startTime, setStartTime] = useState('00:00');
  const [endTime, setEndTime] = useState('23:59');

  const [isPeriodInitialized, setIsPeriodInitialized] = useState(false);
  const [userHasInteracted, setUserHasInteracted] = useState(false);

  const [hasTimeError, setHasTimeError] = useState(false);

  useEffect(() => {
    if (!availabilityEnds || !availabilityStarts) {
      return;
    }

    if (isPeriodInitialized) return;

    setIsDatePickerVisible(true);

    const startDateTime = new Date(availabilityStarts);
    const endDateTime = new Date(availabilityEnds);

    setStartDate(startDateTime);
    setEndDate(endDateTime);

    setStartTime(startDateTime.toTimeString().slice(0, 5));
    setEndTime(endDateTime.toTimeString().slice(0, 5));

    setIsPeriodInitialized(true);
  }, [
    availabilityEnds,
    availabilityStarts,
    isPeriodInitialized,
    setIsDatePickerVisible,
  ]);

  useEffect(() => {
    if (!userHasInteracted) return;
    if (!isDatePickerVisible || !startDate || !endDate) return;
    if (endDate < startDate) return;

    const startDateTime = new Date(startDate);
    const [startHours, startMinutes] = startTime.split(':');
    startDateTime.setHours(parseInt(startHours), parseInt(startMinutes), 0, 0);

    const endDateTime = new Date(endDate);
    const [endHours, endMinutes] = endTime.split(':');
    endDateTime.setHours(parseInt(endHours), parseInt(endMinutes), 0, 0);

    if (endDateTime < startDateTime) {
      setHasTimeError(true);
      setUserHasInteracted(false);
      return;
    } else {
      setHasTimeError(false);
    }

    handlePeriodChange(endDateTime, startDateTime);

    setUserHasInteracted(false);
  }, [
    startDate,
    endDate,
    startTime,
    endTime,
    userHasInteracted,
    isDatePickerVisible,
    handlePeriodChange,
  ]);

  const handleToggle = (isEnabled: boolean) => {
    if (isEnabled) {
      setIsDatePickerVisible(true);
      setUserHasInteracted(true);
      return;
    }

    handleDelete();
    setIsDatePickerVisible(false);
  };

  return (
    <Stack spacing={4} {...getStackProps(props)}>
      <Text fontWeight="bold" fontSize="1.1rem" color={SUBTITLE_COLOR}>
        {t(
          'create.additionalInformation.booking_info.reservation_period.title',
        )}
      </Text>
      <SwitchWithLabel
        id="reservation-period-toggle"
        label={t(
          'create.additionalInformation.booking_info.reservation_period.toggle',
        )}
        checked={isDatePickerVisible}
        onCheckedChange={handleToggle}
        variant={SwitchVariants.SUCCESS}
      />
      {hasTimeError && (
        <Alert variant="danger">
          {t(
            'create.additionalInformation.booking_info.reservation_period.error.endDateTime_before_startDateTime',
          )}
        </Alert>
      )}
      <Inline
        spacing={0}
        alignItems="flex-end"
        flexWrap="wrap"
        className="tw:gap-4"
        opacity={isDatePickerVisible ? 1 : 0.5}
      >
        <DatePeriodPicker
          showHolidaysToggle
          id="reservation-date-picker"
          dateStart={startDate}
          dateEnd={endDate}
          minDate={new Date()}
          disabled={!isDatePickerVisible}
          onDateStartChange={(date) => {
            setStartDate(date);
            setUserHasInteracted(true);
          }}
          onDateEndChange={(date) => {
            setEndDate(date);
            setUserHasInteracted(true);
          }}
          apiHolidays={apiHolidays}
          onShowHolidaysChange={onShowHolidaysChange}
        />
        <TimeSpanPicker
          id="reservation-time-picker"
          disabled={!isDatePickerVisible}
          startTime={startTime}
          endTime={endTime}
          startTimeLabel={t(
            'create.additionalInformation.booking_info.reservation_period.startHour',
          )}
          endTimeLabel={t(
            'create.additionalInformation.booking_info.reservation_period.endHour',
          )}
          onChangeStartTime={(time) => {
            setStartTime(time);
            setUserHasInteracted(true);
          }}
          onChangeEndTime={(time) => {
            setEndTime(time);
            setUserHasInteracted(true);
          }}
          className="tw:min-w-30"
        />
      </Inline>
    </Stack>
  );
};

const LinkModes = {
  SAME: 'same',
  SEPARATE: 'separate',
} as const;

type LinkMode = Values<typeof LinkModes>;

const hasSameLinks = (subEvents: SubEvent[]) => {
  const toLinks = (subEvent: SubEvent) =>
    [
      subEvent.bookingInfo?.url ?? '',
      subEvent.bookingAvailability?.waitingListUrl ?? '',
    ].join('|');

  return subEvents.every(
    (subEvent) => toLinks(subEvent) === toLinks(subEvents[0]),
  );
};

type BookingAvailabilitySectionProps = {
  calendarType: Offer['calendarType'] | undefined;
  subEvents: SubEvent[];
  linkResetKey: number;
  linkMode: LinkMode | undefined;
  urlLabel: UrlLabelValue;
  urlLabelOptions: UrlLabelOption[];
  onChangeLinkMode: (linkMode: LinkMode) => void;
  onChangeBookingInfo: (subEventIndexes: number[], url: string) => void;
  onChangeUrlLabel: (urlLabel: UrlLabelValue) => void;
  onChangeStatus: (
    subEventIndex: number,
    type: Values<typeof BookingAvailabilityType>,
  ) => void;
  onChangeWaitingListUrl: (
    subEventIndexes: number[],
    waitingListUrl: string,
    onError: () => void,
  ) => void;
};

type UrlLabelValue = Values<typeof UrlLabelType> | '';

type UrlLabelOption = { label: string; value: UrlLabelValue };

type ReservationLinkProps = BoxProps & {
  idPrefix: string;
  url: string;
  urlLabel?: UrlLabelValue;
  urlLabelOptions?: UrlLabelOption[];
  onChangeBookingInfo: (url: string, urlLabel: UrlLabelValue) => void;
};

type UrlLabelFieldProps = {
  id: string;
  value: UrlLabelValue;
  options: UrlLabelOption[];
  disabled?: boolean;
  onChange: (urlLabel: UrlLabelValue) => void;
  className?: string;
};

const UrlLabelField = ({
  id,
  value,
  options,
  disabled,
  onChange,
  className,
}: UrlLabelFieldProps) => {
  const { t } = useTranslation();

  return (
    <FormElement
      className={className}
      id={id}
      label={t(
        'create.additionalInformation.booking_info.url_label_dropdown_label',
      )}
      Component={
        <Select
          value={value}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value as UrlLabelValue)}
        >
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </Select>
      }
    />
  );
};

const ReservationLink = ({
  idPrefix,
  url: initialUrl,
  urlLabel: initialUrlLabel = DEFAULT_URL_LABEL,
  urlLabelOptions,
  onChangeBookingInfo,
  ...boxProps
}: ReservationLinkProps) => {
  const { t } = useTranslation();

  const [url, setUrl] = useState(initialUrl);
  const [urlLabel, setUrlLabel] = useState(initialUrlLabel);
  const [hasInvalidUrl, setHasInvalidUrl] = useState(false);

  const handleUrlBlur = () => {
    if (url === '') {
      setHasInvalidUrl(false);
      onChangeBookingInfo('', urlLabel);
      return;
    }

    const prefixedUrl = prefixUrlWithHttps(url);

    if (!isValidUrl(prefixedUrl)) {
      setHasInvalidUrl(true);
      return;
    }

    setHasInvalidUrl(false);
    setUrl(prefixedUrl);
    onChangeBookingInfo(prefixedUrl, urlLabel);
  };

  return (
    <Inline spacing={4} flexWrap="wrap" {...getInlineProps(boxProps)}>
      <FormElement
        className="tw:flex-1"
        id={`${idPrefix}-link`}
        label={t('create.additionalInformation.booking_info.reservation_link')}
        Component={
          <Input
            className="tw:max-w-none"
            type="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            onBlur={handleUrlBlur}
          />
        }
        error={
          hasInvalidUrl &&
          t('create.additionalInformation.booking_info.url_error')
        }
      />
      {urlLabelOptions && (
        <UrlLabelField
          className="tw:flex-1"
          id={`${idPrefix}-url-label`}
          value={urlLabel}
          options={urlLabelOptions}
          disabled={!url}
          onChange={(newUrlLabel) => {
            setUrlLabel(newUrlLabel);
            if (hasInvalidUrl) return;
            onChangeBookingInfo(url, newUrlLabel);
          }}
        />
      )}
    </Inline>
  );
};

const ReservationCard = ({
  title,
  className,
  children,
}: {
  title?: ReactNode;
  className?: string;
  children: ReactNode;
}) => (
  <div
    className={cn(
      'tw:overflow-hidden tw:rounded-lg tw:border tw:border-border tw:bg-panel',
      className,
    )}
  >
    {title && (
      <div className="tw:border-b tw:border-border tw:px-3 tw:py-3">
        <Text fontWeight="bold">{title}</Text>
      </div>
    )}
    <div className="tw:flex tw:flex-col tw:gap-4 tw:p-3 tw:pb-5">
      {children}
    </div>
  </div>
);

const BookingAvailabilitySection = ({
  calendarType,
  subEvents,
  linkResetKey,
  linkMode,
  urlLabel,
  urlLabelOptions,
  onChangeLinkMode,
  onChangeBookingInfo,
  onChangeUrlLabel,
  onChangeStatus,
  onChangeWaitingListUrl,
}: BookingAvailabilitySectionProps) => {
  const { t, i18n } = useTranslation();
  const isMultiple = calendarType === CalendarType.MULTIPLE;
  const allSubEventIndexes = subEvents.map((_subEvent, index) => index);

  const getDisabledReason = (subEvent: SubEvent | undefined) =>
    isTicketmaticUrl(subEvent?.bookingInfo?.url)
      ? t('create.additionalInformation.booking_info.managed_by_ticketmatic')
      : undefined;

  const formatSubEventPeriod = (subEvent: SubEvent) =>
    formatPeriod(subEvent.startDate, subEvent.endDate, i18n.language, t);

  const renderAvailabilityFields = (
    subEvent: SubEvent,
    index: number,
    idPrefix: string,
  ) => (
    <BookingAvailabilityFields
      key={subEvent.bookingInfo?.url ?? ''}
      idPrefix={idPrefix}
      status={
        subEvent.bookingAvailability?.type ?? BookingAvailabilityType.AVAILABLE
      }
      waitingListUrl={subEvent.bookingAvailability?.waitingListUrl ?? ''}
      disabledReason={getDisabledReason(subEvent)}
      onChangeStatus={(status) => onChangeStatus(index, status)}
      onChangeWaitingListUrl={(waitingListUrl, onError) =>
        onChangeWaitingListUrl([index], waitingListUrl, onError)
      }
    />
  );

  if (!isMultiple) {
    return (
      <Stack spacing={3} minWidth="30rem" maxWidth="46rem">
        {subEvents.map((subEvent, index) =>
          renderAvailabilityFields(subEvent, index, 'offer'),
        )}
      </Stack>
    );
  }

  const firstSubEvent = subEvents[0];

  const sameLinks = (
    <Stack spacing={5}>
      <Box>
        <ReservationCard>
          <ReservationLink
            key={linkResetKey}
            idPrefix="all-dates"
            url={firstSubEvent?.bookingInfo?.url ?? ''}
            onChangeBookingInfo={(url) =>
              onChangeBookingInfo(allSubEventIndexes, url)
            }
          />
          <WaitingListUrlField
            key={firstSubEvent?.bookingInfo?.url ?? ''}
            id="all-dates-waiting-list-url"
            waitingListUrl={
              firstSubEvent?.bookingAvailability?.waitingListUrl ?? ''
            }
            disabledReason={getDisabledReason(firstSubEvent)}
            onChangeWaitingListUrl={(waitingListUrl, onError) =>
              onChangeWaitingListUrl(
                allSubEventIndexes,
                waitingListUrl,
                onError,
              )
            }
          />
        </ReservationCard>
      </Box>
      <Stack>
        <Text fontWeight="bold" paddingBottom={4}>
          {renderLabel(
            t('create.additionalInformation.booking_info.status'),
            getDisabledReason(firstSubEvent),
          )}
        </Text>
        {subEvents.map((subEvent, index) => (
          <Box
            key={`${subEvent.startDate}-${index}-${subEvent.bookingInfo?.url ?? ''}`}
            paddingY={4}
            css={`
              border-top: 1px solid ${colors.grey3};
            `}
          >
            <BookingStatusField
              id={`subevent-${index}-status`}
              label={formatSubEventPeriod(subEvent)}
              isLabelInline
              status={
                subEvent.bookingAvailability?.type ??
                BookingAvailabilityType.AVAILABLE
              }
              disabledReason={getDisabledReason(subEvent)}
              onChangeStatus={(status) => onChangeStatus(index, status)}
            />
          </Box>
        ))}
      </Stack>
    </Stack>
  );

  const separateLinks = subEvents.map((subEvent, index) => {
    const idPrefix = `subevent-${index}`;

    return (
      <ReservationCard
        key={`${subEvent.startDate}-${index}`}
        title={formatSubEventPeriod(subEvent)}
      >
        <ReservationLink
          key={linkResetKey}
          idPrefix={idPrefix}
          url={subEvent.bookingInfo?.url ?? ''}
          onChangeBookingInfo={(url) => onChangeBookingInfo([index], url)}
        />
        {renderAvailabilityFields(subEvent, index, idPrefix)}
      </ReservationCard>
    );
  });

  return (
    <Stack spacing={4} maxWidth="46rem">
      <UrlLabelField
        className="tw:mb-8!"
        id="all-dates-url-label"
        value={urlLabel}
        options={urlLabelOptions}
        onChange={onChangeUrlLabel}
      />
      <Text fontWeight="bold">
        {t('create.additionalInformation.booking_info.links_title')}
      </Text>
      <Box className="tw:mb-8!">
        <RadioButtonGroup
          name="reservation-link-mode"
          selected={linkMode}
          variant={RadioButtonVariants.SUCCESS}
          onValueChange={(value) => onChangeLinkMode(value as LinkMode)}
          items={Object.values(LinkModes).map((mode) => ({
            value: mode,
            label: t(
              `create.additionalInformation.booking_info.link_mode.${mode}`,
            ),
          }))}
        />
      </Box>
      {linkMode === LinkModes.SAME ? (
        sameLinks
      ) : (
        <div className="tw:flex tw:flex-col tw:gap-4">{separateLinks}</div>
      )}
    </Stack>
  );
};

const toCachedBookingAvailability = (
  { waitingListUrl, ...bookingAvailability }: BookingAvailability,
  previous: BookingAvailability | undefined,
): BookingAvailability => {
  const cachedWaitingListUrl =
    waitingListUrl === undefined ? previous?.waitingListUrl : waitingListUrl;

  return {
    ...bookingAvailability,
    ...(cachedWaitingListUrl && { waitingListUrl: cachedWaitingListUrl }),
  };
};

const applyReservationChange = (
  subEvent: SubEvent,
  change: SubEventReservationChange | undefined,
): SubEvent => {
  if (!change) return subEvent;

  const withBookingInfo =
    change.bookingInfo === undefined
      ? subEvent
      : change.bookingInfo.url
        ? { ...subEvent, bookingInfo: change.bookingInfo }
        : omit(subEvent, 'bookingInfo');

  return {
    ...withBookingInfo,
    ...(change.bookingAvailability && {
      bookingAvailability: toCachedBookingAvailability(
        change.bookingAvailability,
        subEvent.bookingAvailability,
      ),
    }),
  };
};

const toCalendarSubEvent = ({
  startDate,
  endDate,
  status,
  bookingAvailability,
  bookingInfo,
  childcare,
  hasOvernightStay,
}: SubEvent) => ({
  startDate,
  endDate,
  status,
  bookingAvailability,
  ...(bookingInfo?.url && { bookingInfo }),
  ...(childcare && { childcare }),
  ...(hasOvernightStay !== undefined && { hasOvernightStay }),
});

type SubEventBookingInfoChange = {
  subEventIndexes: number[];
  url: string;
  urlLabel: UrlLabelValue;
  clearsAvailability: boolean;
};

type Props = StackProps & TabContentProps;

const BookingInfoStep = ({
  scope,
  field,
  offerId,
  onSuccessfulChange,
  onValidationChange,
  ...props
}: Props) => {
  const { t, i18n } = useTranslation();
  const [selectedUrlLabel, setSelectedUrlLabel] = useState('');
  const [offerUrl, setOfferUrl] = useState('');
  const [isDatePickerVisible, setIsDatePickerVisible] = useState(false);
  const [pendingTicketmaticChange, setPendingTicketmaticChange] =
    useState<SubEventBookingInfoChange>();
  const [linkResetKey, setLinkResetKey] = useState(0);
  const [linkMode, setLinkMode] = useState<LinkMode>();
  const [isSameLinksConfirmVisible, setIsSameLinksConfirmVisible] =
    useState(false);
  const [sameLinksSourceIndex, setSameLinksSourceIndex] = useState(0);
  const [pendingGeneralLinkRemoval, setPendingGeneralLinkRemoval] =
    useState<UrlLabelValue>();
  const [selectedSubEventUrlLabel, setSelectedSubEventUrlLabel] =
    useState<UrlLabelValue>();
  const queryClient = useQueryClient();

  const eventId = offerId;

  const formComponent = useRef<HTMLFormElement>(null);

  const URL_LABEL_TRANSLATIONS = {
    buy: {
      nl: t(`${urlLabelTranslationString}.buy`, { lng: 'nl' }),
      fr: t(`${urlLabelTranslationString}.buy`, { lng: 'fr' }),
      en: 'Buy tickets',
      de: t(`${urlLabelTranslationString}.buy`, { lng: 'de' }),
    },
    availability: {
      nl: t(`${urlLabelTranslationString}.availability`, { lng: 'nl' }),
      fr: t(`${urlLabelTranslationString}.availability`, { lng: 'fr' }),
      en: 'Check availability',
      de: t(`${urlLabelTranslationString}.availability`, { lng: 'de' }),
    },
    subscribe: {
      nl: t(`${urlLabelTranslationString}.subscribe`, { lng: 'nl' }),
      fr: t(`${urlLabelTranslationString}.subscribe`, { lng: 'fr' }),
      en: 'Subscribe',
      de: t(`${urlLabelTranslationString}.subscribe`, { lng: 'de' }),
    },
    reserve: {
      nl: t(`${urlLabelTranslationString}.reserve`, { lng: 'nl' }),
      fr: t(`${urlLabelTranslationString}.reserve`, { lng: 'fr' }),
      en: 'Reserve places',
      de: t(`${urlLabelTranslationString}.reserve`, { lng: 'de' }),
    },
  };

  const URL_LABELS = [
    {
      label: t(
        'create.additionalInformation.booking_info.url_type_labels.reserve',
      ),
      value: UrlLabelType.RESERVE,
    },
    {
      label: t(
        'create.additionalInformation.booking_info.url_type_labels.subscribe',
      ),
      value: UrlLabelType.SUBSCRIBE,
    },
    {
      label: t('create.additionalInformation.booking_info.url_type_labels.buy'),
      value: UrlLabelType.BUY,
    },
    {
      label: t(
        'create.additionalInformation.booking_info.url_type_labels.availability',
      ),
      value: UrlLabelType.AVAILABILITY,
    },
  ];

  const getOfferByIdQuery = useGetOfferByIdQuery({ id: offerId, scope });

  const bookingInfo = getOfferByIdQuery.data?.bookingInfo;
  const subEvents = getOfferByIdQuery.data?.subEvent ?? [];
  const calendarType = getOfferByIdQuery.data?.calendarType;
  const canEditBookingAvailability =
    calendarType === CalendarType.SINGLE ||
    calendarType === CalendarType.MULTIPLE;
  const isSingle = calendarType === CalendarType.SINGLE;
  const isMultiple = calendarType === CalendarType.MULTIPLE;
  const hasGeneralLink = (isSingle || isMultiple) && !!bookingInfo?.url;

  useEffect(() => {
    if (linkMode !== undefined || !isMultiple) return;
    setLinkMode(
      hasSameLinks(getOfferByIdQuery.data?.subEvent ?? [])
        ? LinkModes.SAME
        : LinkModes.SEPARATE,
    );
  }, [linkMode, isMultiple, getOfferByIdQuery.data?.subEvent]);

  const reservationLinkInfo = isSingle
    ? subEvents[0]?.bookingInfo
    : bookingInfo;

  const subEventUrlLabel =
    selectedSubEventUrlLabel ??
    getUrlLabelType(
      subEvents.find((subEvent) => !!subEvent.bookingInfo?.url)?.bookingInfo
        ?.urlLabel?.en,
    );

  const toUrlLabelTranslations = (urlLabelType: string) =>
    URL_LABEL_TRANSLATIONS[urlLabelType] ??
    URL_LABEL_TRANSLATIONS[DEFAULT_URL_LABEL];

  const toSubEventBookingInfo = (url: string, urlLabelType: UrlLabelValue) =>
    url ? { url, urlLabel: toUrlLabelTranslations(urlLabelType) } : {};

  const { register, handleSubmit, formState, control, setValue, getValues } =
    useForm<FormData>({
      mode: 'onBlur',
      resolver: yupResolver(schema),
      reValidateMode: 'onBlur',
      shouldFocusError: false,
    });

  useEffect(() => {
    const hasOfferBookingInfo =
      !!bookingInfo && Object.keys(bookingInfo).length > 0;
    const hasSubEventReservation = (
      getOfferByIdQuery.data?.subEvent ?? []
    ).some((subEvent) => !!subEvent.bookingInfo?.url);

    onValidationChange(
      hasOfferBookingInfo || hasSubEventReservation
        ? ValidationStatus.SUCCESS
        : ValidationStatus.NONE,
      field,
    );

    if (!bookingInfo) return;

    if (bookingInfo.url) {
      setOfferUrl(bookingInfo.url);
    }

    Object.values(ContactInfoType)
      .filter((type) => type !== ContactInfoType.URL)
      .forEach((type) => {
        if (bookingInfo?.[type]) {
          setValue(type, bookingInfo[type]);
        }
      });

    if (bookingInfo.availabilityStarts) {
      setValue('availabilityStarts', bookingInfo.availabilityStarts);
    }

    if (bookingInfo.availabilityEnds) {
      setValue('availabilityEnds', bookingInfo.availabilityEnds);
    }
  }, [
    field,
    offerId,
    setValue,
    bookingInfo,
    getOfferByIdQuery.data?.subEvent,
    onValidationChange,
  ]);

  useEffect(() => {
    if (!bookingInfo?.urlLabel?.en) return;

    if (bookingInfo.urlLabel.en) {
      const urlLabel = getUrlLabelType(bookingInfo.urlLabel.en);
      setSelectedUrlLabel(urlLabel);
    }
  }, [bookingInfo?.urlLabel?.en]);

  const [availabilityStarts, availabilityEnds] = useWatch({
    control,
    name: ['availabilityStarts', 'availabilityEnds'],
  });

  const addBookingInfoMutation = useAddOfferBookingInfoMutation({
    onMutate: async (newPayload) => {
      await queryClient.cancelQueries({
        queryKey: [scope, { id: eventId }],
      });

      const previousEventInfo: any = queryClient.getQueryData([
        scope,
        { id: eventId },
      ]);

      queryClient.setQueryData([scope, { id: eventId }], () => {
        return { ...previousEventInfo, bookingInfo: newPayload.bookingInfo };
      });

      return { previousEventInfo };
    },
    onError: (_err, _newBookingInfo, context) => {
      queryClient.setQueryData(
        ['events', { id: eventId }],
        context.previousEventInfo,
      );
    },
    onSuccess: onSuccessfulChange,
  });

  const handleAddBookingInfoMutation = (newBookingInfo: BookingInfo) => {
    const bookingInfo = newBookingInfo;
    const newUrlLabels =
      bookingInfo.urlLabel ?? toUrlLabelTranslations(selectedUrlLabel);

    if (bookingInfo.url) {
      bookingInfo.url = prefixUrlWithHttps(bookingInfo.url);
    }

    if (bookingInfo.url && !isValidUrl(bookingInfo.url)) {
      return;
    }

    if (bookingInfo.url === '') {
      delete bookingInfo.urlLabel;
      delete bookingInfo.url;
    }

    if (bookingInfo.phone === '') {
      delete bookingInfo.phone;
    }

    if (bookingInfo.email === '') {
      delete bookingInfo.email;
    }

    if (!isDatePickerVisible) {
      delete bookingInfo.availabilityEnds;
      delete bookingInfo.availabilityStarts;
    }

    addBookingInfoMutation.mutate({
      eventId,
      bookingInfo: {
        ...bookingInfo,
        ...('url' in bookingInfo && {
          urlLabel: newUrlLabels,
        }),
      },
      scope,
    });
  };

  const restorePreviousOffer = (
    _error: unknown,
    _variables: unknown,
    context: { previousOffer?: Offer } | undefined,
  ) => {
    if (context?.previousOffer) {
      queryClient.setQueryData<Offer>(
        [scope, { id: eventId }],
        context.previousOffer,
      );
    }
    setLinkResetKey((key) => key + 1);
  };

  const changeSubEventReservationMutation =
    useChangeSubEventReservationMutation({
      onMutate: async ({
        changes,
      }: {
        changes: SubEventReservationChange[];
      }) => {
        const queryKey = [scope, { id: eventId }];
        await queryClient.cancelQueries({ queryKey });
        const previousOffer = queryClient.getQueryData<Offer>(queryKey);

        queryClient.setQueryData<Offer>(queryKey, (offer) => {
          if (!offer?.subEvent) return offer;
          return {
            ...offer,
            subEvent: offer.subEvent.map((subEvent, index) =>
              applyReservationChange(
                subEvent,
                changes.find(({ id }) => id === index),
              ),
            ),
          };
        });

        return { previousOffer };
      },
      onError: restorePreviousOffer,
      onSuccess: onSuccessfulChange,
    });

  const changeCalendarMutation = useChangeCalendarMutation({
    onMutate: async ({
      updatedSubEvents,
    }: {
      updatedSubEvents: SubEvent[];
    }) => {
      const queryKey = [scope, { id: eventId }];
      await queryClient.cancelQueries({ queryKey });
      const previousOffer = queryClient.getQueryData<Offer>(queryKey);

      queryClient.setQueryData<Offer>(queryKey, (offer) =>
        offer ? { ...offer, subEvent: updatedSubEvents } : offer,
      );

      return { previousOffer };
    },
    onError: restorePreviousOffer,
    onSuccess: onSuccessfulChange,
  });

  const saveSubEventReservationChanges = (
    changes: SubEventReservationChange[],
    options?: { onError?: () => void; onSuccess?: () => void },
  ) => {
    const removesBookingInfo = changes.some(
      ({ id, bookingInfo }) =>
        bookingInfo && !bookingInfo.url && !!subEvents[id]?.bookingInfo?.url,
    );

    if (!removesBookingInfo) {
      changeSubEventReservationMutation.mutate({ eventId, changes }, options);
      return;
    }

    const updatedSubEvents = subEvents.map((subEvent, index) =>
      applyReservationChange(
        subEvent,
        changes.find(({ id }) => id === index),
      ),
    );

    changeCalendarMutation.mutate(
      {
        id: eventId,
        calendarType,
        subEvent: updatedSubEvents.map(toCalendarSubEvent),
        updatedSubEvents,
      },
      options,
    );
  };

  const handleChangeSubEventStatus = (
    subEventIndex: number,
    type: Values<typeof BookingAvailabilityType>,
  ) => {
    saveSubEventReservationChanges([
      { id: subEventIndex, bookingAvailability: { type } },
    ]);
  };

  const handleChangeSubEventsWaitingListUrl = (
    subEventIndexes: number[],
    waitingListUrl: string,
    onError: () => void,
  ) => {
    saveSubEventReservationChanges(
      subEventIndexes.map((id) => ({
        id,
        bookingAvailability: {
          type:
            subEvents[id]?.bookingAvailability?.type ??
            BookingAvailabilityType.AVAILABLE,
          waitingListUrl,
        },
      })),
      { onError },
    );
  };

  const saveSubEventBookingInfo = ({
    subEventIndexes,
    url,
    urlLabel,
    clearsAvailability,
  }: SubEventBookingInfoChange) => {
    const bookingInfo = toSubEventBookingInfo(url, urlLabel);

    saveSubEventReservationChanges(
      subEventIndexes.map((id) => ({
        id,
        bookingInfo,
        ...(clearsAvailability && {
          bookingAvailability: {
            type: BookingAvailabilityType.AVAILABLE,
            waitingListUrl: '',
          },
        }),
      })),
      clearsAvailability
        ? {
            onSuccess: () =>
              queryClient.invalidateQueries({
                queryKey: [scope, { id: eventId }],
              }),
          }
        : undefined,
    );
  };

  const handleChangeSubEventBookingInfo = (
    subEventIndexes: number[],
    url: string,
    urlLabel: UrlLabelValue = subEventUrlLabel,
  ) => {
    const changedSubEvents = subEventIndexes.map((index) => subEvents[index]);
    const clearsAvailability =
      isTicketmaticUrl(url) &&
      changedSubEvents.some((subEvent) => url !== subEvent?.bookingInfo?.url);
    const change = { subEventIndexes, url, urlLabel, clearsAvailability };

    const hasAvailabilityToClear = changedSubEvents.some(
      (subEvent) =>
        !!subEvent?.bookingAvailability?.waitingListUrl ||
        (subEvent?.bookingAvailability?.type ??
          BookingAvailabilityType.AVAILABLE) !==
          BookingAvailabilityType.AVAILABLE,
    );

    if (clearsAvailability && hasAvailabilityToClear) {
      setPendingTicketmaticChange(change);
      return;
    }

    saveSubEventBookingInfo(change);
  };

  const handleChangeSubEventsUrlLabel = (urlLabel: UrlLabelValue) => {
    const previousUrlLabel = selectedSubEventUrlLabel;
    setSelectedSubEventUrlLabel(urlLabel);

    const changes = subEvents
      .map((subEvent, id) => ({ id, bookingInfo: subEvent.bookingInfo }))
      .filter(({ bookingInfo }) => !!bookingInfo?.url)
      .map(({ id, bookingInfo }) => ({
        id,
        bookingInfo: {
          ...bookingInfo,
          ...toSubEventBookingInfo(bookingInfo.url, urlLabel),
        },
      }));

    if (changes.length === 0) return;

    saveSubEventReservationChanges(changes, {
      onError: () => setSelectedSubEventUrlLabel(previousUrlLabel),
    });
  };

  const handleChangeLinkMode = (newLinkMode: LinkMode) => {
    if (newLinkMode === LinkModes.SAME && !hasSameLinks(subEvents)) {
      setSameLinksSourceIndex(0);
      setIsSameLinksConfirmVisible(true);
      return;
    }

    setLinkMode(newLinkMode);
  };

  const handleConfirmSameLinks = () => {
    const source = subEvents[sameLinksSourceIndex];
    const url = source?.bookingInfo?.url ?? '';
    const waitingListUrl = source?.bookingAvailability?.waitingListUrl ?? '';
    const bookingInfo = toSubEventBookingInfo(url, subEventUrlLabel);

    saveSubEventReservationChanges(
      subEvents.map((subEvent, id) => {
        const clearsAvailability =
          isTicketmaticUrl(url) && url !== subEvent.bookingInfo?.url;

        return {
          id,
          bookingInfo,
          bookingAvailability: clearsAvailability
            ? { type: BookingAvailabilityType.AVAILABLE, waitingListUrl: '' }
            : {
                type:
                  subEvent.bookingAvailability?.type ??
                  BookingAvailabilityType.AVAILABLE,
                waitingListUrl,
              },
        };
      }),
      { onSuccess: () => setLinkResetKey((key) => key + 1) },
    );

    setIsSameLinksConfirmVisible(false);
    setLinkMode(LinkModes.SAME);
  };

  const handleConfirmTicketmaticChange = () => {
    saveSubEventBookingInfo(pendingTicketmaticChange);
    setPendingTicketmaticChange(undefined);
  };

  const handleCancelTicketmaticChange = () => {
    setPendingTicketmaticChange(undefined);
    setLinkResetKey((key) => key + 1);
  };

  const handleChangeGeneralLink = (
    url: string,
    urlLabelType: UrlLabelValue,
  ) => {
    if (url === '') {
      setPendingGeneralLinkRemoval(urlLabelType);
      return;
    }

    handleChangeOfferBookingInfo(url, urlLabelType);
  };

  const handleConfirmGeneralLinkRemoval = () => {
    handleChangeOfferBookingInfo('', pendingGeneralLinkRemoval);
    setPendingGeneralLinkRemoval(undefined);
  };

  const handleCancelGeneralLinkRemoval = () => {
    setPendingGeneralLinkRemoval(undefined);
    setLinkResetKey((key) => key + 1);
  };

  const handleChangeOfferBookingInfo = (url: string, urlLabelType: string) => {
    setOfferUrl(url);
    setSelectedUrlLabel(urlLabelType);

    handleAddBookingInfoMutation({
      ...getValues(),
      url,
      urlLabel: toUrlLabelTranslations(urlLabelType),
    });
  };

  const handleChangeBookingPeriod = (
    availabilityEnds: Date,
    availabilityStarts: Date,
  ) => {
    const isoEndDate = formatDateToISO(availabilityEnds);
    const isoStartDate = formatDateToISO(availabilityStarts);

    setValue('availabilityEnds', isoEndDate);
    setValue('availabilityStarts', isoStartDate);

    const formValues = getValues();

    handleAddBookingInfoMutation({
      ...formValues,
      url: offerUrl,
      availabilityEnds: isoEndDate,
      availabilityStarts: isoStartDate,
    });
  };

  const handleDeleteBookingPeriod = () => {
    const formValues = getValues();

    handleAddBookingInfoMutation({
      ...formValues,
      url: offerUrl,
      availabilityEnds: undefined,
      availabilityStarts: undefined,
    });
  };

  return (
    <Stack maxWidth="75rem" spacing={5} {...getStackProps(props)}>
      <Text fontWeight="bold" fontSize="1.1rem">
        {t('create.additionalInformation.booking_info.section_title')}
      </Text>
      <Stack
        as="form"
        spacing={4}
        onBlur={() =>
          handleAddBookingInfoMutation({ ...getValues(), url: offerUrl })
        }
        ref={formComponent}
      >
        <Text fontWeight="bold" fontSize="1.1rem" color={SUBTITLE_COLOR}>
          {t('create.additionalInformation.booking_info.contact_details')}
        </Text>
        <Inline spacing={4} flexWrap="wrap" maxWidth="38rem">
          {Object.keys(ContactInfoType)
            .map((key) => ContactInfoType[key])
            .filter((type) => type !== ContactInfoType.URL)
            .map((type) => (
              <FormElement
                key={type}
                className="tw:flex-1"
                id={type}
                label={t(`create.additionalInformation.booking_info.${type}`)}
                Component={
                  <Input
                    placeholder={t(
                      `create.additionalInformation.booking_info.${type}`,
                    )}
                    {...register(type)}
                  />
                }
                error={
                  formState.errors?.[type] &&
                  t(`create.additionalInformation.booking_info.${type}_error`)
                }
              />
            ))}
        </Inline>
      </Stack>
      <ReservationPeriod
        handlePeriodChange={handleChangeBookingPeriod}
        handleDelete={handleDeleteBookingPeriod}
        availabilityEnds={availabilityEnds}
        availabilityStarts={availabilityStarts}
        isDatePickerVisible={isDatePickerVisible}
        setIsDatePickerVisible={setIsDatePickerVisible}
      />
      <Stack spacing={4} className="tw:mb-4!">
        <Text fontWeight="bold" fontSize="1.1rem" color={SUBTITLE_COLOR}>
          {t('create.additionalInformation.booking_info.url')}
        </Text>
        {hasGeneralLink && (
          <ReservationCard
            className="tw:mb-8! tw:max-w-[46rem]"
            title={t(
              'create.additionalInformation.booking_info.general_link.title',
            )}
          >
            <Text>
              {t('create.additionalInformation.booking_info.general_link.info')}
            </Text>
            <ReservationLink
              key={linkResetKey}
              idPrefix="general"
              url={bookingInfo.url}
              urlLabel={getUrlLabelType(bookingInfo.urlLabel?.en)}
              urlLabelOptions={URL_LABELS}
              onChangeBookingInfo={handleChangeGeneralLink}
            />
          </ReservationCard>
        )}
        {getOfferByIdQuery.data && !isMultiple && (
          <ReservationLink
            key={linkResetKey}
            idPrefix="offer"
            maxWidth="46rem"
            url={reservationLinkInfo?.url ?? ''}
            urlLabel={getUrlLabelType(reservationLinkInfo?.urlLabel?.en)}
            urlLabelOptions={URL_LABELS}
            onChangeBookingInfo={
              isSingle
                ? (url, urlLabel) =>
                    handleChangeSubEventBookingInfo([0], url, urlLabel)
                : handleChangeOfferBookingInfo
            }
          />
        )}
        {canEditBookingAvailability && getOfferByIdQuery.data && (
          <BookingAvailabilitySection
            calendarType={calendarType}
            subEvents={subEvents}
            linkResetKey={linkResetKey}
            linkMode={linkMode}
            urlLabel={subEventUrlLabel}
            urlLabelOptions={URL_LABELS}
            onChangeLinkMode={handleChangeLinkMode}
            onChangeBookingInfo={(subEventIndexes, url) =>
              handleChangeSubEventBookingInfo(subEventIndexes, url)
            }
            onChangeUrlLabel={handleChangeSubEventsUrlLabel}
            onChangeStatus={handleChangeSubEventStatus}
            onChangeWaitingListUrl={handleChangeSubEventsWaitingListUrl}
          />
        )}
      </Stack>
      <Modal
        visible={pendingGeneralLinkRemoval !== undefined}
        variant={ModalVariants.QUESTION}
        size={ModalSizes.MD}
        title={t(
          'create.additionalInformation.booking_info.general_link_remove_confirm.title',
        )}
        confirmTitle={t(
          'create.additionalInformation.booking_info.general_link_remove_confirm.confirm',
        )}
        cancelTitle={t(
          'create.additionalInformation.booking_info.general_link_remove_confirm.cancel',
        )}
        onConfirm={handleConfirmGeneralLinkRemoval}
        onClose={handleCancelGeneralLinkRemoval}
      >
        <Stack padding={4}>
          <Text>
            {t(
              'create.additionalInformation.booking_info.general_link_remove_confirm.body',
            )}
          </Text>
        </Stack>
      </Modal>
      <Modal
        visible={isSameLinksConfirmVisible}
        variant={ModalVariants.QUESTION}
        size={ModalSizes.MD}
        title={t(
          'create.additionalInformation.booking_info.same_links_confirm.title',
        )}
        confirmTitle={t(
          'create.additionalInformation.booking_info.same_links_confirm.confirm',
        )}
        cancelTitle={t(
          'create.additionalInformation.booking_info.same_links_confirm.cancel',
        )}
        onConfirm={handleConfirmSameLinks}
        onClose={() => setIsSameLinksConfirmVisible(false)}
      >
        <Stack padding={4} spacing={4}>
          <Text>
            {t(
              'create.additionalInformation.booking_info.same_links_confirm.body',
            )}
          </Text>
          <Text>
            {t(
              'create.additionalInformation.booking_info.same_links_confirm.choose',
            )}
          </Text>
          <FormElement
            id="same-links-source"
            label={t(
              'create.additionalInformation.booking_info.same_links_confirm.source',
            )}
            Component={
              <Select
                value={String(sameLinksSourceIndex)}
                onChange={(e) =>
                  setSameLinksSourceIndex(Number(e.target.value))
                }
              >
                {subEvents.map((subEvent, index) => (
                  <option key={`${subEvent.startDate}-${index}`} value={index}>
                    {formatPeriod(
                      subEvent.startDate,
                      subEvent.endDate,
                      i18n.language,
                      t,
                    )}
                  </option>
                ))}
              </Select>
            }
          />
        </Stack>
      </Modal>
      <Modal
        visible={!!pendingTicketmaticChange}
        variant={ModalVariants.QUESTION}
        size={ModalSizes.MD}
        title={t(
          'create.additionalInformation.booking_info.ticketmatic_confirm.title',
        )}
        confirmTitle={t(
          'create.additionalInformation.booking_info.ticketmatic_confirm.confirm',
        )}
        cancelTitle={t(
          'create.additionalInformation.booking_info.ticketmatic_confirm.cancel',
        )}
        onConfirm={handleConfirmTicketmaticChange}
        onClose={handleCancelTicketmaticChange}
      >
        <Stack padding={4}>
          <Text>
            {t(
              'create.additionalInformation.booking_info.ticketmatic_confirm.body',
            )}
          </Text>
        </Stack>
      </Modal>
    </Stack>
  );
};

export { BookingInfoStep };
