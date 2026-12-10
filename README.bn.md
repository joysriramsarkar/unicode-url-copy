# Unicode URL Copy

**ব্রাউজারের Address Bar-এ যে নিরাপদ, পাঠযোগ্য Unicode URL দেখা যায়, সম্পূর্ণ URL কপি করলেও সেটিই যেন পাওয়া যায়।**

এই প্রকল্পের লক্ষ্য বাংলা, চীনা, জাপানি, কোরীয়, আরবি, রুশসহ non-Latin URL কপি করার সময় অপ্রয়োজনীয় `%E0%A6...` percent-encoding এড়ানো। ব্রাউজারের অভ্যন্তরীণ canonical URL, navigation, security checks বা network request বদলানো হবে না।

## উদাহরণ

Address bar-এ দেখা যায়:

```text
https://bn.wikipedia.org/wiki/মাউন্ট_রাশমোর
```

কিন্তু কপি করলে পাওয়া যায়:

```text
https://bn.wikipedia.org/wiki/%E0%A6%AE%E0%A6%BE%E0%A6%89%E0%A6%A8%E0%A7%8D%E0%A6%9F_%E0%A6%B0%E0%A6%BE%E0%A6%B6%E0%A6%AE%E0%A7%8B%E0%A6%B0
```

দুটি একই resource নির্দেশ করে। এই প্রকল্পের প্রস্তাব: সম্পূর্ণ URL কপি করলে `text/plain`-এ browser-এর নিরাপদ, সম্পূর্ণ, human-readable Unicode URL থাকবে; আর URL-aware clipboard format-এ canonical URL রাখা যাবে।

## Firefox-এ আগে থেকেই কী আছে?

Firefox-এর `about:config`-এ `browser.urlbar.decodeURLsOnCopy` চালু করলে সম্পূর্ণ address-bar URL কপি করার সময় human-readable percent-decoded URL পাওয়া যায়। এই প্রকল্পের লেখক জটিল বাংলা যুক্তবর্ণসহ সেটি পরীক্ষা করে ভালো ফল পেয়েছেন। এই পরীক্ষাকে আমরা বাস্তব prior art হিসেবে ধরছি।

## গুরুত্বপূর্ণ নীতি

- URL parsing বা internal canonical representation বদলানো হবে না।
- Browser-এর নিজস্ব নিরাপদ URL display formatter পুনর্ব্যবহার করতে হবে।
- সম্পূর্ণ URL কপি করলে readable Unicode `text/plain`-এ থাকবে।
- `text/uri-list` ও native URL format-এ canonical URL রাখা যেতে পারে **যেখানে platform-এর copy path ইতিমধ্যে তেমন format লেখে** — প্রথম Chromium implementation-এর লক্ষ্য শুধু `text/plain` (desktop-এ বর্তমানে অন্য format লেখাই হয় না; iOS-এ `UTTypeURL` আলাদাভাবে লেখা হয়)।
- আংশিক selection হুবহু কপি হবে। সম্পূর্ণ কপি চেনার জন্য selection-এর শুরুর অবস্থানই যথেষ্ট নয় — পুরো selection extent / select-all অবস্থা জানতে হবে।
- `%2F`, `%3F`, `%23`, `%20`, `%25`-এর মতো ASCII escapes নির্বিচারে ডিকোড করা যাবে না।
- IDN spoofing check কখনো বাদ দেওয়া যাবে না।

## ফাইলগুলো

- [SPEC.md](SPEC.md): প্রস্তাবিত নিয়ম
- [EXPLAINER.md](EXPLAINER.md): সমস্যার ব্যাখ্যা ও নকশা
- [SECURITY.md](SECURITY.md): নিরাপত্তা বিবেচনা
- [IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md): Chromium, Firefox, WebKit-এ কাজের পরিকল্পনা
- [reference/python/](reference/python/): পরীক্ষাযোগ্য Python reference formatter
- [reference/javascript/](reference/javascript/): একই formatter-এর JavaScript সংস্করণ (একই test vectors-এ যাচাই করা)
- [demo/](demo/): browser demo — পেজে entered text রূপান্তর করে দেখায়; কোনো browser-এর address-bar copy আচরণ বদলায় না
- [tests/](tests/): বাংলা ও অন্যান্য ভাষার test vectors (মোট ৩৬টি)
- [proposals/](proposals/): browser vendor ও standards group-এ পাঠানোর draft

## চালানো

Python 3.10+ লাগবে; বাইরের package লাগবে না।

```bash
python tools/format_url.py 'https://bn.wikipedia.org/wiki/%E0%A6%AE%E0%A6%BE%E0%A6%89%E0%A6%A8%E0%A7%8D%E0%A6%9F_%E0%A6%B0%E0%A6%BE%E0%A6%B6%E0%A6%AE%E0%A7%8B%E0%A6%B0'
python -m unittest discover -s tests -v
node tools/format_url.mjs 'https://bn.wikipedia.org/wiki/%E0%A6%AE%E0%A6%BE%E0%A6%89%E0%A6%A8%E0%A7%8D%E0%A6%9F_%E0%A6%B0%E0%A6%BE%E0%A6%B6%E0%A6%AE%E0%A7%8B%E0%A6%B0'
node --test tests/test_reference.mjs
python -m http.server   # এরপর http://localhost:8000/demo/ খুলুন
```

**সীমাবদ্ধতা:** এই repository-র reference code নিজে Chrome/Firefox/Safari-র আচরণ বদলায় না। প্রকৃত পরিবর্তনের জন্য browser engine/application-এ native implementation এবং vendor acceptance দরকার। Python code IDN hostname ডিকোড করে না; সেটি browser-এর spoof-checked formatter-এর কাজ।
