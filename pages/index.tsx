import Shop from '../src/App';
import Head from 'next/head';
import {useEffect} from 'react';

export default function Home() {
  useEffect(() => {
    if ('serviceWorker' in navigator && location.protocol === 'https:') {
      navigator.serviceWorker.register('/sofia-sw.js', {scope: '/'}).catch(() => {
        // The live storefront also works when offline storage is unavailable.
      });
    }
  }, []);
  return <><Head>
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"/>
    <title>SOFIA FLOWERS · Gullar va buketlar</title>
    <meta name="description" content="Bugungi vitrinadan buket tanlang va Toshkent bo‘ylab yetkazib berishga buyurtma bering."/>
    <link rel="manifest" href="/sofia.webmanifest"/>
    <link rel="apple-touch-icon" sizes="180x180" href="/sofia-180.png"/>
    <link rel="icon" type="image/png" href="/sofia-192.png"/>
    <meta name="mobile-web-app-capable" content="yes"/>
    <meta name="apple-mobile-web-app-capable" content="yes"/>
    <meta name="apple-mobile-web-app-title" content="Sofia Flowers"/>
    <meta name="theme-color" content="#fbf8f3"/>
    </Head><Shop/></>;
}
