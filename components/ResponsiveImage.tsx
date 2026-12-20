import {responsiveSrcSet} from '@/lib/content';
type Props = {src:string; alt:string; className?:string; priority?:boolean; sizes?:string; style?:React.CSSProperties};
export function ResponsiveImage({src,alt,className,priority=false,sizes='(max-width: 768px) 100vw, 55vw',style}:Props) {
  return <img src={src} srcSet={responsiveSrcSet(src)} sizes={sizes} alt={alt} className={className} data-parallax-image={className?.includes('parallax-image') ? '' : undefined} loading={priority?'eager':'lazy'} fetchPriority={priority?'high':'auto'} decoding="async" style={style}/>;
}
