# Alkyon · iPhone: το παρατεταμένο πάτημα στον χάρτη δεν ανοίγει το «Σε αυτό το σημείο» (1/12/2026)

## Αιτία (έλεγχος στο main `ba2056b`, 1.14.114)
- `v4/map-view.js` ~γρ. 1333: το μενού ανοίγει μόνο από `map.on('contextmenu', …)`.
- Το iOS (WebKit) **δεν στέλνει ποτέ** `contextmenu` σε παρατεταμένο άγγιγμα. Το Android Chrome στέλνει, γι' αυτό εκεί δουλεύει.
- Το Leaflet 1.9.4 το καλύπτει με τον handler `tapHold`, που όμως ενεργοποιείται μόνο αν `touchNative && safari && mobile`. Το `safari` βγαίνει από το αν το userAgent περιέχει «Safari».
- Το WKWebView της εφαρμογής Capacitor (και η PWA από την αρχική οθόνη) έχει userAgent **χωρίς** «Safari» → `tapHold` κλειστό → δεν υπάρχει καθόλου long-press στο iPhone/iPad.
- Το `tap:true` στο `L.map(...)` δεν κάνει τίποτα στο 1.9 (η επιλογή αφαιρέθηκε).

## Διόρθωση (μία γραμμή, `v4/map-view.js` ~1330)
```js
var iosT=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
map=L.map(lmEl,{zoomControl:false,attributionControl:true,tapHold:iosT,tapTolerance:15}).setView(...);
```
- Μόνο στο iOS/iPadOS, ώστε να μην ανοίγει δύο φορές στο Android (εκεί έρχεται και το εγγενές `contextmenu`).
- Ο `tapHold` ακυρώνεται μόνος του σε κίνηση >15px ή δεύτερο δάχτυλο, άρα δεν συγκρούεται με pan/pinch ούτε με το `tapZoom`.
- Δοκιμή συσκευής: iPhone TestFlight — κράτα ~0,6 δλ. στον χάρτη → «Σε αυτό το σημείο». Android: ανοίγει μία φορά μόνο.
- Αν θέλουμε το ίδιο και στους μικρούς χάρτες (`bite-form.js`, `coordpick.js`), ελέγχουμε αν χρησιμοποιούν `contextmenu` (σήμερα όχι).
