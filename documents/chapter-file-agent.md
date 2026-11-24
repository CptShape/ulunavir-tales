# Ulunavir Tales için Word dosyasından chapter hazırlama

Bu yönergeyi bir veya daha fazla Word dosyasıyla (`.docx`) birlikte uygula. Amaç, hikâye metnini ve sırasını koruyarak her chapter için Ulunavir Tales'e aktarılabilir bir JSON dosyası çıkarmak. Projedeki karakter listesi sonraki chapter'larda da kullanılacak.

## 1. Word dosyasını ve proje karakterlerini incele

1. Word metnini paragraf, başlık, diyalog ve görsel sırasıyla oku. `.docx` paketini doğrudan okuyorsan `word/document.xml` içindeki gömülü görsel referanslarını `word/_rels/document.xml.rels` üzerinden çöz. Görselin metindeki yerini çizim öğesinden al. Görselleri `word/media/` klasöründeki dosya sırasından yerleştirme. Anchor ile yerleştirilmiş görseller için metin çıpasını esas al ve yeri belirsiz olanları kullanıcıya göster.
2. Birden fazla chapter varsa açık bölüm başlıklarını ve kullanıcının verdiği sıralamayı kullan. Bölüm sınırları veya başlığı belirsizse sor. Kaynak metni yeniden yazma, konuşma ekleme veya anlatıyı özetleme. Markdown'a çevirirken metni, paragraf ayrımlarını, desteklenen başlıkları, vurguları ve listeleri koru. Site Markdown'da doğrudan karşılığı olmayan Word düzenini teslim notunda belirt.
3. Kullanıcının **hikâye projesinin** kökünde `characters.json` ara. Aynı kişiyi kayıtlı adı, bilinen takma adı ve metin bağlamıyla eşleştir. Eşleşme belirsizse kullanıcıya sor. Var olan karakterin `dialogId` değerini, adını, renklerini ve portresini kullan. Sadece bu bölümde geçmesi yeni bir kayıt oluşturmak için yeterli değildir.
4. Her yeni karakter için görünen adı, benzersiz ve kalıcı diyalog ID'sini, ana rengi ve ikincil rengi belirle. ID'lerde küçük ASCII harf, rakam, kısa çizgi veya alt çizgi kullan. Renkleri `#RRGGBB` biçiminde ver.
5. Yeni karakterin portresi için proje klasöründe ve görsel alt klasörlerinde dosya adı karakterin adıyla eşleşen bir görsel ara. Uzantıyı, büyük-küçük harf farkını ve boşluk, kısa çizgi veya alt çizgi ayrımını eşleştirmede göz ardı et. Tek bir açık eşleşme varsa onu varsayılan olarak seç. Birden fazla eşleşme varsa aday yolları göster ve hangisinin kullanılacağını sor. Eşleşme yoksa kullanıcıdan bir görsel dosyası, proje içi dosya yolu veya doğrudan görsel bağlantısı iste. Kullanıcı portresiz devam etmeyi seçebilir.
6. Onayı istemeden önce **tüm yeni karakterleri tek bir tabloda, her karakter için bir satır** olacak şekilde göster. Her satırda karakteri, önerdiğin görünen adı, diyalog ID'sini, iki renk kodunu ve kullanmayı önerdiğin portreyi yaz. Portre için proje köküne göre dosya yolunu ya da URL'yi göster. Görsel seçimi açıksa bunu aynı satırda belirt. Örneğin:

   | Karakter | Görünen ad | Diyalog ID'si | Ana renk | İkincil renk | Önerilen portre |
   | --- | --- | --- | --- | --- | --- |
   | Mira | Mira | `mira` | `#405C63` | `#D8BF85` | `portraits/Mira.png` — proje klasöründe bulundu |
   | Nadir | Nadir | `nadir` | `#50435D` | `#E0BD9B` | Dosya veya görsel bağlantısı bekleniyor |

   Tablonun ardından şöyle sor: “Bu karakterleri tablodaki bilgilerle kaydetmemi onaylıyor musun? Değiştirmek istediğin adı, ID'yi veya rengi karakteri belirterek yazabilirsin. Portreyi değiştirmek için ‘Mira için bunun yerine bu görseli kullan’ diyerek dosya ya da bağlantı gönderebilirsin. Portresi eksik karakterler için görsel ekleyebilir veya portresiz devam etmemi isteyebilirsin.”

7. Kullanıcı değişiklik isterse tabloyu güncelle ve son hâlini yeniden onaya sun. Onaydan sonra yalnızca seçilen portreleri hazırla. Proje içi portre için yükleme yetkisi varsa bölüm 3'teki Pixhost adımlarını kullan. Kullanıcı doğrudan bir görsel URL'si verdiyse bağlantıyı doğrula ve yeniden yüklemeden kullan. Siteye aktarılacak `portraitUrl` alanına erişilebilir bir HTTP(S) görsel bağlantısı yaz. Yerel dosya yolunu yalnızca onay tablosunda göster. Portresiz devam onaylandıysa alanı boş bırak veya atla.
8. Onaylanan karakterleri `characters.json` dosyasına ekle ve mevcut kayıtları koru. Kayıtlı bir karakterin görünen adı değişse bile diyalog ID'sini koru, çünkü eski chapter'lar o ID'yi kullanır.

`characters.json` dosyasının tamamı sitede **Characters → Import characters** ile kullanılabilir. Aşağıdaki kayıt örnektir. `dialogId` Word'deki konuşmaları işaretlemek için kullanılan kalıcı ID'dir. Site kendi dahili kayıt ID'sini üretir.

```json
{
  "format": "ulunavir-characters",
  "version": 1,
  "characters": [
    {
      "dialogId": "mira",
      "displayName": "Mira",
      "mainColor": "#405C63",
      "secondaryColor": "#D8BF85"
    }
  ]
}
```

Karakterin mevcut bir portresi varsa isteğe bağlı `portraitUrl` alanını koru. Her chapter dosyasına o bölümde geçen karakterlerin onaylanmış kayıtlarını kopyala.

## 2. Konuşmacıları diyalog sözdizimiyle işaretle

Konuşmacısı belli olan her repliği asıl yerinde ayrı bir satıra yaz. Satır başında `[dialog:mira] Replik metni` biçimini kullan. Köşeli parantezden sonra repliği aynı satırda bırak. Repliğin metnini ve noktalamasını koru. Kaynakta görünen konuşmacı etiketi ID ile değiştirilebilir. Repliği çevreleyen anlatım veya hareket ayrı paragrafta kalır. Sıralı birden fazla konuşma paragrafı varsa her birini aynı ID ile ayrı işaretle. Konuşmacı belirsizse ilgili alıntıyı ve konumunu kullanıcıya göster. Çözülemeyen atıfları düz metin olarak koru ve teslimde listele.

## 3. Görselleri Pixhost'a yükle ve metindeki yerini işaretle

1. Kullanıcının yükleme yetkisi verdiği görselleri özgün konumları ve varsa Word'deki alternatif metinleriyle eşleştir. Yükleme yetkisi açık değilse karakter onayıyla birlikte sor. Pixhost bağlantısı görseli bağlantıyı bilenlerle paylaşır. Word dosyasının tamamını yükleme.
2. [Pixhost'un resmî API'sini](https://pixhost.to/api/index.html) kullan. `POST https://api.pixhost.to/images` adresine `multipart/form-data` olarak `img` dosyasını ve uygun `content_type` değerini gönder. `0` genel kitleye uygun görseller, `1` yetişkin içerik içindir. İstek başlığında `Accept: application/json` kullan ve multipart sınırını HTTP istemcisinin oluşturmasına izin ver.

   ```powershell
   curl.exe --fail-with-body -H 'Accept: application/json' -F 'img=@gorsel.png' -F 'content_type=0' 'https://api.pixhost.to/images'
   ```

3. Başarılı yanıttaki `th_url` değerini kaydet. Sitenin tam boy görsel yolu için `https://tN.pixhost.to/thumbs/...` bağlantısını `https://imgN.pixhost.to/images/...` olarak doğrula. Dosyada API'den gelen `th_url` veya doğrulanmış doğrudan `imgN` bağlantısı kullanılabilir. `show_url` bir görsel sayfasıdır ve chapter dosyasındaki `url` alanına uygun değildir. Aynı görsel birden fazla yerde geçiyorsa bir kez yükle ve doğrulanmış URL'yi yeniden kullan. Yükleme, bağlantı veya yer eşleştirmesi sonuçlanmadıysa dosyayı yayına hazır olarak sunma. Sorunlu görseli ve konumunu bildir.
4. Her benzersiz görsele chapter içinde `pier-map` gibi bir ID ver. Görselin geçtiği her yerde ayrı satıra `![İskele haritası](@image:pier-map)` yaz. Aynı görselin birden fazla konumu aynı ID'ye işaret edebilir. Kaynakta alternatif metin yoksa kısa ve nesnel bir betimleme kullan.

## 4. Her chapter için bir dosya oluştur

Dosyaları UTF-8 JSON olarak, bir chapter için bir dosya olacak şekilde yaz. İçe aktarma dosya adlarını doğal sayı sırasıyla işler. Okuma sırasını `01-iskele.chapter.json` ve `02-fener.chapter.json` gibi adlarla belirt. Her chapter için benzersiz bir UUID üret ve aynı chapter düzeltildiğinde veya yeniden gönderildiğinde `importId` değerini koru. Aynı Arc'a daha önce aktarılmış bir `importId` tekrar eklenmez. Mevcut chapter'da düzeltme yapmak için editörü kullan.

```json
{
  "format": "ulunavir-chapter",
  "version": 1,
  "importId": "8d3cf727-cac9-4ce1-b0ab-3285dd73c452",
  "title": "İskele",
  "body": "Fenerin ışığı söndü.\n\n[dialog:mira] Kim var orada?\n\n![İskele haritası](@image:pier-map)",
  "characters": [
    {
      "dialogId": "mira",
      "displayName": "Mira",
      "mainColor": "#405C63",
      "secondaryColor": "#D8BF85"
    }
  ],
  "images": [
    {
      "id": "pier-map",
      "name": "İskele haritası",
      "url": "https://t1.pixhost.to/thumbs/1234/5678_pier-map.png"
    }
  ]
}
```

Örnekteki URL biçimi gösterir. Gerçek dosyada doğrulanmış doğrudan HTTPS görsel bağlantısını kullan. Kaynakta zaten barındırılan bir görselin bağlantısını yeniden yüklemeden kullanabilirsin. Karakter veya görsel yoksa ilgili alan `[]` olur. Başlığı tek satırda ve 200 karakter içinde tut. `body` bir Markdown metnidir. JSON içinde satır sonlarını `\n` olarak yaz. Her diyalog ID'sinin `characters` dizisinde tanımlı, her `@image:` referansının `images` dizisinde karşılığı ve her görsel kaydının metinde en az bir konumu olduğunu doğrula.

Kaynakta müzik ve başlangıç konumları varsa isteğe bağlı `soundtracks` dizisine kayıtları ekle. Her kayıt `id`, `label`, `url` ve `trackType` alanlarını içerir. `url` bir YouTube bağlantısı veya doğrudan MP3 adresidir. İsteğe bağlı `volumeMultiplier` alanı parçanın ses çarpanını yüzde olarak belirler. `body` içinde `[music: parca-id]` satırını kaynakla eşleşen yere koy. Müzik konumları kaynakta belirtilmemişse kullanıcı editörde yerlerini seçebilir.

## 5. Dosyaları teslim et

Güncellenen `characters.json` ve sıralı `.chapter.json` dosyalarını kullanıcıya göster. Kaynaktan dönüştürülen chapter'ları, yeni ve yeniden kullanılan karakterleri, yüklenen görselleri ve açık kalan kararları kısaca listele.

Kullanıcı sitede **Creator → Story → Arc → Import Chapter** yoluyla dosyaları toplu seçebilir. Bir seçimde en fazla 20 dosya ve toplam 7,5 MB, dosya başına en fazla 750 KB kabul edilir. Chapter'lar Arc'ın son phase'ine taslak olarak eklenir. Diyaloglar karakter renkleriyle gösterilir ve görseller hem kaynak konumlarında hem referans görselleri alanında görünür. Editörde **Saved preview** ile kontrol et, müzik işaretlerini yerleştir ve yayın durumunu kullanıcı belirlesin.
