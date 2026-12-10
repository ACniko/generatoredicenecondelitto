import React from 'react';

export type IconProps = React.SVGProps<SVGSVGElement>;

const withDefaultAccessibility = <P extends IconProps>(
  Component: React.FC<IconProps>,
): React.FC<IconProps> => (props) => {
  const { 'aria-label': ariaLabel, ...rest } = props;
  const labelled = typeof ariaLabel === 'string' && ariaLabel.trim().length > 0;
  return <Component focusable="false" aria-hidden={labelled ? undefined : true} aria-label={ariaLabel} {...(rest as IconProps)} />;
};

const DetectiveSvg: React.FC<IconProps> = ({ className, ...props }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    {...props}
  >
    <path d="M20.5 8c-3.2 2.7-7.3 2.7-10.5 0A8.5 8.5 0 1 0 3.5 8M12 12v1M12 22v-5M12 22a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM4.2 4.2l-1.4 1.4M19.8 4.2l1.4 1.4" />
  </svg>
);

const UserGroupSvg: React.FC<IconProps> = ({ className, ...props }) => (
  <svg xmlns="http://www.w3.org/2000/svg" className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" {...props}>
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
  </svg>
);

const BeakerSvg: React.FC<IconProps> = ({ className, ...props }) => (
  <svg xmlns="http://www.w3.org/2000/svg" className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" {...props}>
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.363-.472M6.58 15.428a2 2 0 01-1.022-.547l-2.363-.472a1.995 1.995 0 01-1.504-2.316l.303-.596a1.995 1.995 0 012.316-1.504l2.363.472M19.428 15.428l-.303.597a1.995 1.995 0 01-2.316 1.504l-2.363-.472M6.58 15.428l.303.597a1.995 1.995 0 002.316 1.504l2.363-.472M4.5 8.5l.75-1.5M19.5 8.5l-.75-1.5M9 11l.5 2M15 11l-.5 2M12 5V2m0 3c-2.486 0-4.5 2.015-4.5 4.5S9.514 14 12 14s4.5-2.015 4.5-4.5S14.486 5 12 5z" />
  </svg>
);

const MapSvg: React.FC<IconProps> = ({ className, ...props }) => (
  <svg xmlns="http://www.w3.org/2000/svg" className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" {...props}>
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13v-6m0 6l6-3m-6 3V7m6 10l5.447 2.724A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13v-6m0 6l-6-3" />
  </svg>
);

const UserSvg: React.FC<IconProps> = ({ className, ...props }) => (
  <svg xmlns="http://www.w3.org/2000/svg" className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" {...props}>
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
  </svg>
);

const BookOpenSvg: React.FC<IconProps> = ({ className, ...props }) => (
  <svg xmlns="http://www.w3.org/2000/svg" className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" {...props}>
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
  </svg>
);

const KeySvg: React.FC<IconProps> = ({ className, ...props }) => (
  <svg xmlns="http://www.w3.org/2000/svg" className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" {...props}>
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H5v-2H3v-2H1v-4a6 6 0 016-6h4a6 6 0 016 6z" />
  </svg>
);

const HourGlassSvg: React.FC<IconProps> = ({ className, ...props }) => (
  <svg xmlns="http://www.w3.org/2000/svg" className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" {...props}>
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
  </svg>
);

const ArrowUturnLeftSvg: React.FC<IconProps> = ({ className, ...props }) => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className={className} {...props}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M9 15L3 9m0 0l6-6M3 9h12a6 6 0 010 12h-3" />
  </svg>
);

export const DetectiveIcon = withDefaultAccessibility(DetectiveSvg);
export const UserGroupIcon = withDefaultAccessibility(UserGroupSvg);
export const BeakerIcon = withDefaultAccessibility(BeakerSvg);
export const MapIcon = withDefaultAccessibility(MapSvg);
export const UserIcon = withDefaultAccessibility(UserSvg);
export const BookOpenIcon = withDefaultAccessibility(BookOpenSvg);
export const KeyIcon = withDefaultAccessibility(KeySvg);
export const HourGlassIcon = withDefaultAccessibility(HourGlassSvg);
export const ArrowUturnLeftIcon = withDefaultAccessibility(ArrowUturnLeftSvg);

export const DocumentIcon = withDefaultAccessibility((props: React.SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M6 3.5h8l4 4v13H6zM14 3.5v4h4M9 12h6m-6 4h6" />
  </svg>
));

export const LockIcon = withDefaultAccessibility((props: React.SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <rect x="5.5" y="10" width="13" height="10" rx="2" /><path d="M8.5 10V7a3.5 3.5 0 1 1 7 0v3M12 14.5v2" />
  </svg>
));
