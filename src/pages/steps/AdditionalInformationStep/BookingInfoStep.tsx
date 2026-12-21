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
import { Alert, AlertVariants } from '@/ui/Alert';
import { DatePeriodPicker } from '@/ui/DatePeriodPicker';
import { FormElement } from '@/ui/FormElement';
import { Inline } from '@/ui/Inline';
import { Input } from '@/ui/Input';
import { Modal, ModalSizes, ModalVariants } from '@/ui/Modal';
import { Select } from '@/ui/Select';
import { cn } from '@/ui/shadcn/utils';
import { getStackProps, Stack, StackProps } from '@/ui/Stack';
import { SwitchVariants } from '@/ui/Switch';
import { SwitchWithLabel } from '@/ui/SwitchWithLabel';
import { Text } from '@/ui/Text';
import { TimeSpanPicker } from '@/ui/TimeSpanPicker';
import { formatDateToISO } from '@/utils/formatDateToISO';
import { formatPeriod } from '@/utils/formatPeriod';
import { isTicketmaticUrl } from '@/utils/isTicketmaticUrl';
import { isValidEmail, isValidPhone, isValidUrl } from '@/utils/isValidInfo';
import { prefixUrlWithHttps } from '@/utils/url';

import { TabContentProps, ValidationStatus } from './AdditionalInformationStep';
import {
  BookingAvailabilityFields,
  FieldsRow,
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
      <Text fontWeight="bold" fontSize="1.1rem">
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

type BookingAvailabilitySectionProps = {
  subEvents: SubEvent[];
  disabled: boolean;
  resetKey: number;
  onChangeBookingInfo: (
    subEventIndex: number,
    url: string,
    urlLabel: UrlLabelValue,
  ) => void;
  onChangeStatus: (
    subEventIndex: number,
    type: Values<typeof BookingAvailabilityType>,
  ) => void;
  onChangeWaitingListUrl: (
    subEventIndex: number,
    waitingListUrl: string,
    onError: () => void,
  ) => void;
};

type UrlLabelValue = Values<typeof UrlLabelType>;

const URL_LABEL_OPTIONS = [
  UrlLabelType.SUBSCRIBE,
  UrlLabelType.BUY,
  UrlLabelType.RESERVE,
  UrlLabelType.AVAILABILITY,
];

const ENGLISH_URL_LABELS = {
  [UrlLabelType.BUY]: 'Buy tickets',
  [UrlLabelType.RESERVE]: 'Reserve places',
  [UrlLabelType.AVAILABILITY]: 'Check availability',
  [UrlLabelType.SUBSCRIBE]: 'Subscribe',
};

const getUrlLabel = (bookingInfo?: BookingInfo) => {
  const englishUrlLabel = bookingInfo?.urlLabel?.en?.toLowerCase() ?? '';
  return (
    URL_LABEL_OPTIONS.find((urlLabel) => englishUrlLabel.includes(urlLabel)) ??
    UrlLabelType.RESERVE
  );
};

type ReservationLinkProps = {
  idPrefix: string;
  url: string;
  urlLabel: UrlLabelValue;
  className?: string;
  onChangeBookingInfo: (url: string, urlLabel: UrlLabelValue) => void;
};

const ReservationLink = ({
  idPrefix,
  url: initialUrl,
  urlLabel: initialUrlLabel,
  onChangeBookingInfo,
  className,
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
    <FieldsRow className={className}>
      <FormElement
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
      <FormElement
        id={`${idPrefix}-url-label`}
        label={t(
          'create.additionalInformation.booking_info.url_label_dropdown_label',
        )}
        Component={
          <Select
            className="tw:w-full"
            value={urlLabel}
            disabled={!url}
            onChange={(e) => {
              const newUrlLabel = e.target.value as UrlLabelValue;
              setUrlLabel(newUrlLabel);
              if (hasInvalidUrl) return;
              onChangeBookingInfo(url, newUrlLabel);
            }}
          >
            {URL_LABEL_OPTIONS.map((value) => (
              <option key={value} value={value}>
                {t(`${urlLabelTranslationString}.${value}`)}
              </option>
            ))}
          </Select>
        }
      />
    </FieldsRow>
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
  subEvents,
  disabled,
  resetKey,
  onChangeBookingInfo,
  onChangeStatus,
  onChangeWaitingListUrl,
}: BookingAvailabilitySectionProps) => {
  const { t, i18n } = useTranslation();

  const getDisabledReason = (subEvent: SubEvent) =>
    isTicketmaticUrl(subEvent.bookingInfo?.url)
      ? t('create.additionalInformation.booking_info.managed_by_ticketmatic')
      : undefined;

  return (
    <fieldset
      disabled={disabled}
      className={cn(
        'tw:m-0 tw:flex tw:min-w-0 tw:max-w-184 tw:flex-col tw:gap-6 tw:border-0 tw:p-0',
        disabled && 'tw:opacity-50',
      )}
    >
      {subEvents.map((subEvent, index) => {
        const idPrefix = `subevent-${index}`;

        return (
          <ReservationCard
            key={`${subEvent.startDate}-${index}`}
            title={formatPeriod(
              subEvent.startDate,
              subEvent.endDate,
              i18n.language,
              t,
            )}
          >
            <ReservationLink
              key={resetKey}
              idPrefix={idPrefix}
              url={subEvent.bookingInfo?.url ?? ''}
              urlLabel={getUrlLabel(subEvent.bookingInfo)}
              onChangeBookingInfo={(url, urlLabel) =>
                onChangeBookingInfo(index, url, urlLabel)
              }
            />
            <BookingAvailabilityFields
              key={`${resetKey}-${subEvent.bookingInfo?.url ?? ''}`}
              idPrefix={idPrefix}
              status={
                subEvent.bookingAvailability?.type ??
                BookingAvailabilityType.AVAILABLE
              }
              waitingListUrl={
                subEvent.bookingAvailability?.waitingListUrl ?? ''
              }
              disabledReason={getDisabledReason(subEvent)}
              onChangeStatus={(status) => onChangeStatus(index, status)}
              onChangeWaitingListUrl={(waitingListUrl, onError) =>
                onChangeWaitingListUrl(index, waitingListUrl, onError)
              }
            />
          </ReservationCard>
        );
      })}
    </fieldset>
  );
};

const CLEARED_BOOKING_AVAILABILITY = {
  type: BookingAvailabilityType.AVAILABLE,
  waitingListUrl: '',
};

const hasAvailabilityInfo = (bookingAvailability?: BookingAvailability) =>
  !!bookingAvailability?.waitingListUrl ||
  bookingAvailability?.type === BookingAvailabilityType.UNAVAILABLE;

const hasReservationInfo = ({ bookingInfo, bookingAvailability }: SubEvent) =>
  !!bookingInfo?.url || hasAvailabilityInfo(bookingAvailability);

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
  subEventIndex: number;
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
  const { t } = useTranslation();
  const [isDatePickerVisible, setIsDatePickerVisible] = useState(false);
  const [pendingTicketmaticChange, setPendingTicketmaticChange] =
    useState<SubEventBookingInfoChange>();
  const [resetKey, setResetKey] = useState(0);
  const [isGeneralLinkRemovalVisible, setIsGeneralLinkRemovalVisible] =
    useState(false);
  const [isRemovingGeneralLink, setIsRemovingGeneralLink] = useState(false);
  const queryClient = useQueryClient();

  const resetFields = () => setResetKey((key) => key + 1);

  const eventId = offerId;

  const formComponent = useRef<HTMLFormElement>(null);

  const getUrlLabelTranslations = (urlLabel: UrlLabelValue) => ({
    nl: t(`${urlLabelTranslationString}.${urlLabel}`, { lng: 'nl' }),
    fr: t(`${urlLabelTranslationString}.${urlLabel}`, { lng: 'fr' }),
    de: t(`${urlLabelTranslationString}.${urlLabel}`, { lng: 'de' }),
    en: ENGLISH_URL_LABELS[urlLabel],
  });

  const getOfferByIdQuery = useGetOfferByIdQuery({ id: offerId, scope });

  const offer = getOfferByIdQuery.data;
  const bookingInfo = offer?.bookingInfo;
  const subEvents = offer?.subEvent ?? [];
  const calendarType = offer?.calendarType;
  const hasDates =
    calendarType === CalendarType.SINGLE ||
    calendarType === CalendarType.MULTIPLE;
  const generalUrl = bookingInfo?.url ?? '';
  const hasGeneralLink = generalUrl !== '';
  const generalUrlLabel = getUrlLabel(bookingInfo);
  const hasDateLinks = subEvents.some(
    (subEvent) => !!subEvent.bookingInfo?.url,
  );
  const showsDateLinksWarning =
    !hasGeneralLink && hasDateLinks && !isRemovingGeneralLink;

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

  const [availabilityStarts, availabilityEnds] = useWatch({
    control,
    name: ['availabilityStarts', 'availabilityEnds'],
  });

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
    resetFields();
  };

  const addBookingInfoMutation = useAddOfferBookingInfoMutation({
    onMutate: async ({ bookingInfo }: { bookingInfo: BookingInfo }) => {
      const queryKey = [scope, { id: eventId }];
      await queryClient.cancelQueries({ queryKey });
      const previousOffer = queryClient.getQueryData<Offer>(queryKey);

      queryClient.setQueryData<Offer>(queryKey, (offer) =>
        offer ? { ...offer, bookingInfo } : offer,
      );

      return { previousOffer };
    },
    onError: restorePreviousOffer,
    onSuccess: onSuccessfulChange,
  });

  const handleAddBookingInfoMutation = async (newBookingInfo: BookingInfo) => {
    const bookingInfo = newBookingInfo;
    const newUrlLabels =
      bookingInfo.urlLabel ??
      offer?.bookingInfo?.urlLabel ??
      getUrlLabelTranslations(generalUrlLabel);

    if (bookingInfo.url) {
      bookingInfo.url = prefixUrlWithHttps(bookingInfo.url);
    }

    if (bookingInfo.url && !isValidUrl(bookingInfo.url)) {
      return false;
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

    try {
      await addBookingInfoMutation.mutateAsync({
        eventId,
        bookingInfo: {
          ...bookingInfo,
          ...('url' in bookingInfo && {
            urlLabel: newUrlLabels,
          }),
        },
        scope,
      });
      return true;
    } catch {
      return false;
    }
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

  const saveSubEventReservationChanges = async (
    changes: SubEventReservationChange[],
  ) => {
    const removesBookingInfo = changes.some(
      ({ id, bookingInfo }) =>
        bookingInfo && !bookingInfo.url && !!subEvents[id]?.bookingInfo?.url,
    );

    try {
      if (!removesBookingInfo) {
        await changeSubEventReservationMutation.mutateAsync({
          eventId,
          changes,
        });
        return true;
      }

      const updatedSubEvents = subEvents.map((subEvent, index) =>
        applyReservationChange(
          subEvent,
          changes.find(({ id }) => id === index),
        ),
      );

      await changeCalendarMutation.mutateAsync({
        id: eventId,
        calendarType,
        subEvent: updatedSubEvents.map(toCalendarSubEvent),
        updatedSubEvents,
      });
      return true;
    } catch {
      return false;
    }
  };

  const handleChangeSubEventStatus = (
    subEventIndex: number,
    type: Values<typeof BookingAvailabilityType>,
  ) => {
    saveSubEventReservationChanges([
      { id: subEventIndex, bookingAvailability: { type } },
    ]);
  };

  const handleChangeSubEventWaitingListUrl = async (
    subEventIndex: number,
    waitingListUrl: string,
    onError: () => void,
  ) => {
    const isSaved = await saveSubEventReservationChanges([
      {
        id: subEventIndex,
        bookingAvailability: {
          type:
            subEvents[subEventIndex]?.bookingAvailability?.type ??
            BookingAvailabilityType.AVAILABLE,
          waitingListUrl,
        },
      },
    ]);
    if (!isSaved) onError();
  };

  const saveSubEventBookingInfo = async ({
    subEventIndex,
    url,
    urlLabel,
    clearsAvailability,
  }: SubEventBookingInfoChange) => {
    const bookingInfo = url
      ? { url, urlLabel: getUrlLabelTranslations(urlLabel) }
      : {};

    const isSaved = await saveSubEventReservationChanges([
      {
        id: subEventIndex,
        bookingInfo,
        bookingAvailability: clearsAvailability
          ? CLEARED_BOOKING_AVAILABILITY
          : undefined,
      },
    ]);
    if (isSaved && clearsAvailability) {
      queryClient.invalidateQueries({ queryKey: [scope, { id: eventId }] });
    }
  };

  const handleChangeSubEventBookingInfo = (
    subEventIndex: number,
    url: string,
    urlLabel: UrlLabelValue,
  ) => {
    const { bookingInfo, bookingAvailability } = subEvents[subEventIndex];
    const clearsAvailability =
      isTicketmaticUrl(url) && url !== bookingInfo?.url;
    const change = { subEventIndex, url, urlLabel, clearsAvailability };

    if (clearsAvailability && hasAvailabilityInfo(bookingAvailability)) {
      setPendingTicketmaticChange(change);
      return;
    }

    saveSubEventBookingInfo(change);
  };

  const handleConfirmTicketmaticChange = () => {
    saveSubEventBookingInfo(pendingTicketmaticChange);
    setPendingTicketmaticChange(undefined);
  };

  const handleCancelTicketmaticChange = () => {
    setPendingTicketmaticChange(undefined);
    resetFields();
  };

  const handleChangeOfferBookingInfo = (
    url: string,
    urlLabel: UrlLabelValue,
  ) => {
    handleAddBookingInfoMutation({
      ...getValues(),
      url,
      urlLabel: getUrlLabelTranslations(urlLabel),
    });
  };

  const handleChangeGeneralLink = (url: string, urlLabel: UrlLabelValue) => {
    if (url === '') {
      if (hasGeneralLink) setIsGeneralLinkRemovalVisible(true);
      return;
    }

    handleChangeOfferBookingInfo(url, urlLabel);
  };

  const clearFilledInDates = async () => {
    const changes = subEvents.flatMap((subEvent, id) =>
      hasReservationInfo(subEvent)
        ? [
            {
              id,
              ...(subEvent.bookingInfo?.url && { bookingInfo: {} }),
              bookingAvailability: CLEARED_BOOKING_AVAILABILITY,
            },
          ]
        : [],
    );

    if (changes.length === 0) return true;

    return saveSubEventReservationChanges(changes);
  };

  const handleConfirmGeneralLinkRemoval = async () => {
    setIsGeneralLinkRemovalVisible(false);
    setIsRemovingGeneralLink(true);

    const isGeneralLinkRemoved = await handleAddBookingInfoMutation({
      ...getValues(),
      url: '',
    });
    if (isGeneralLinkRemoved) await clearFilledInDates();

    setIsRemovingGeneralLink(false);
    resetFields();
  };

  const handleCancelGeneralLinkRemoval = () => {
    setIsGeneralLinkRemovalVisible(false);
    resetFields();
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
      url: generalUrl,
      availabilityEnds: isoEndDate,
      availabilityStarts: isoStartDate,
    });
  };

  const handleDeleteBookingPeriod = () => {
    const formValues = getValues();

    handleAddBookingInfoMutation({
      ...formValues,
      url: generalUrl,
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
          handleAddBookingInfoMutation({ ...getValues(), url: generalUrl })
        }
        ref={formComponent}
      >
        <Text fontWeight="bold" fontSize="1.1rem">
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
        <Text fontWeight="bold" fontSize="1.1rem">
          {t('create.additionalInformation.booking_info.url')}
        </Text>
        {hasDates && (
          <div className="tw:flex tw:flex-col tw:gap-8">
            <div className="tw:flex tw:flex-col tw:gap-4 tw:lg:flex-row tw:lg:items-start">
              <ReservationCard
                className="tw:max-w-184 tw:flex-1"
                title={t(
                  'create.additionalInformation.booking_info.general_link.title',
                )}
              >
                <ReservationLink
                  key={resetKey}
                  idPrefix="offer"
                  url={generalUrl}
                  urlLabel={generalUrlLabel}
                  onChangeBookingInfo={handleChangeGeneralLink}
                />
              </ReservationCard>
              {!hasGeneralLink && !showsDateLinksWarning && (
                <Alert className="tw:lg:w-md tw:lg:shrink-0">
                  {t(
                    'create.additionalInformation.booking_info.general_link.required_first',
                  )}
                </Alert>
              )}
              {showsDateLinksWarning && (
                <Alert
                  variant={AlertVariants.WARNING}
                  className="tw:lg:w-md tw:lg:shrink-0"
                >
                  {t(
                    'create.additionalInformation.booking_info.general_link.required_for_date_links',
                  )}
                </Alert>
              )}
            </div>
            <BookingAvailabilitySection
              subEvents={subEvents}
              disabled={!hasGeneralLink}
              resetKey={resetKey}
              onChangeBookingInfo={handleChangeSubEventBookingInfo}
              onChangeStatus={handleChangeSubEventStatus}
              onChangeWaitingListUrl={handleChangeSubEventWaitingListUrl}
            />
          </div>
        )}
        {offer && !hasDates && (
          <ReservationLink
            key={resetKey}
            idPrefix="offer"
            className="tw:max-w-184"
            url={generalUrl}
            urlLabel={generalUrlLabel}
            onChangeBookingInfo={handleChangeOfferBookingInfo}
          />
        )}
      </Stack>
      <Modal
        visible={isGeneralLinkRemovalVisible}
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
