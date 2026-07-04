import { Button, Card } from '@/shared';

const StatCard = ({
  title,
  titleLink,
  value,
  icon,
  trend,
  subtitle,
  className = '',
  loading: cardLoading,
}: {
  title: string | React.ReactNode;
  titleLink?: {
    href: string;
    label: string;
  };
  value: string | number;
  icon: React.ReactNode;
  trend?: string;
  subtitle?: string;
  className?: string;
  loading?: boolean;
}) => (
  <Card
    className={`p-6 transition-all duration-300 ${className}`}
    shadow="medium"
    rounded="medium">
    {cardLoading ? (
      <div className="animate-pulse">
        <div className="h-6 bg-gray-200 rounded w-1/2 mb-4"></div>
        <div className="h-8 bg-gray-200 rounded w-1/4 mb-2"></div>
        <div className="h-4 bg-gray-200 rounded w-3/4"></div>
      </div>
    ) : (
      <>
        <div className="flex justify-between items-start mb-4">
          <div className="w-full">
            {titleLink ? (
              <div className="text-sm w-full font-medium text-gray-600 dark:text-gray-400 flex items-center justify-between gap-2">
                <div className="flex items-center text-nowrap gap-2">
                  {icon}
                  <span>{title}</span>
                </div>
                <div className="flex">
                  <Button
                    href={titleLink?.href}
                    variant="link"
                    className="hover:underline text-nowrap text-sm">
                    {titleLink?.label}
                  </Button>
                </div>
              </div>
            ) : (
              <div className="text-sm w-full py-2 font-medium text-gray-600 dark:text-gray-400 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  {icon}
                  <span>{title}</span>
                </div>
              </div>
            )}
            <h3 className="text-3xl font-bold text-gray-900 dark:text-white mt-2">
              {value}
            </h3>
            {subtitle && (
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                {subtitle}
              </p>
            )}
          </div>
          {trend && (
            <span
              className={`text-sm font-medium ${
                trend.startsWith('+')
                  ? 'text-green-600 dark:text-green-400'
                  : 'text-red-600 dark:text-red-400'
              }`}>
              {trend}
            </span>
          )}
        </div>
      </>
    )}
  </Card>
);

export default StatCard;
