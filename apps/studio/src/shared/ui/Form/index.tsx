import {
  useForm,
  FormProvider,
  type SubmitHandler,
  type UseFormReturn,
  type FieldValues,
  type DefaultValues,
} from 'react-hook-form';
import type { ReactNode } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import type { ZodType } from 'zod';

interface FormProps<TFormValues extends FieldValues> {
  onSubmit: SubmitHandler<TFormValues>;
  children: (methods: UseFormReturn<TFormValues>) => ReactNode;
  schema?: ZodType<TFormValues, any, any>;
  defaultValues?: DefaultValues<TFormValues>;
  className?: string;
}

export const Form = <TFormValues extends FieldValues>({
  onSubmit,
  children,
  schema,
  defaultValues,
  className,
}: FormProps<TFormValues>) => {
  const methods = useForm<TFormValues>({
    resolver: schema ? zodResolver(schema) : undefined,
    defaultValues,
  });

  return (
    <FormProvider {...methods}>
      <form onSubmit={methods.handleSubmit(onSubmit)} className={className}>
        {children(methods)}
      </form>
    </FormProvider>
  );
};
