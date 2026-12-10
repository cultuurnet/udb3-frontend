import { yupResolver } from '@hookform/resolvers/yup';
import { DeepPartial, Path, useForm } from 'react-hook-form';
import * as yup from 'yup';

import { isEmptyObject } from '@/types/EmptyObject';

import { FormDataUnion, StepsConfiguration } from '../Steps';

const useParseStepConfiguration = (
  configurations: Array<StepsConfiguration>,
) => {
  const schema = yup
    .object(
      configurations.reduce<Record<Path<FormDataUnion>, any> | {}>(
        (acc, config) => {
          if (!config.name || !config.validation) return acc;

          return {
            ...acc,
            [config.name]: config.validation,
          };
        },
        {},
      ),
    )
    .required();

  const resolver = yupResolver(schema);

  const defaultValues = configurations.reduce<DeepPartial<FormDataUnion> | {}>(
    (acc, config) => {
      if (!config.name || !config.defaultValue) return acc;
      return {
        ...acc,
        [config.name]: config.defaultValue,
      };
    },
    {},
  );

  const form = useForm<FormDataUnion>({
    resolver,
    defaultValues: isEmptyObject(defaultValues) ? undefined : defaultValues,
  });

  return { form };
};

export { useParseStepConfiguration };
