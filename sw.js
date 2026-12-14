/* 복구 페이지: 예전 앱의 서비스 워커를 대체해 스스로 해제합니다(캐시만 비우고 장부 데이터는 건드리지 않음). */
self.addEventListener("install",()=>self.skipWaiting());
self.addEventListener("activate",e=>e.waitUntil((async()=>{ const ks=await caches.keys(); await Promise.all(ks.filter(k=>k.startsWith("ldg-")&&k!=="ldg-fonts").map(k=>caches.delete(k))); await self.registration.unregister(); })()));
