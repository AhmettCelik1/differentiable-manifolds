// The Turkish lessons use the same chapter IDs, page references and interactive figures.
chapterTr({
  id:'home', part:'', title:'Giriş',
  get html(){return H`
<p class="chap">Etkileşimli ders notları</p>
<h1>Diferansiyellenebilir Manifoldlar</h1>
<p class="lead">Eğri bir yüzeyde nasıl türev alırız? Nokta kümesinden paralel taşımaya kadar yedi katmanı aynı yüzey üzerinde inceleyin.</p>
${fig('whole')}
<h2>Bu notlar nasıl kullanılır?</h2>
<p>Bölüm başındaki bağlantılar dijital defterin ilgili sayfasını açar. Önce şekil üzerinde bir tahminde bulunun. Bir noktayı sürükleyin veya parametreyi değiştirin. Sonra gördüğünüz değişimi tanımdaki ifadeyle karşılaştırın.</p>
<p>Dijital defter: Prof. Dr. Fatma KARACA'nın ders notlarından, izniyle derlenmiştir. Derleyen: Ahmet Çelik.</p>
<p>Şekillerde genellikle <span class="c-x">mavi ilk yönü</span>, <span class="c-y">turuncu ikinci yönü</span>, <span class="c-m">pembe ise sonucu</span> gösterir. Üç boyutlu yüzeyleri sürükleyerek döndürebilirsiniz.</p>
<h2>İçindekiler</h2>${tocHtml()}
<h2>Altı adımda dersin özeti</h2>
<ol><li>Topoloji yakınlığı, homeomorfizma topolojik eşdeğerliği belirler.</li>
<li>Manifold yerel olarak Öklid uzayı gibidir. Haritalar koordinat verir. Düzgün geçişler türev almamızı sağlar.</li>
<li>Teğet uzay yüzeyi, türev dönüşümü de dönüşümü birinci mertebeden yaklaştırır.</li>
<li>Vektör alanı hareketi belirler. Bir 1-form vektörü ölçer. Tensörler bu işlemi çok sayıda değişkene genişletir.</li>
<li>Lie parantezi iki akışın sırasının etkisini ölçer. Konneksiyon farklı noktalardaki vektörleri karşılaştırır.</li>
<li>Torsiyon ve eğrilik konneksiyona bağlıdır. Bianchi özdeşlikleri bu tensörlerin sağladığı bağıntılardır.</li></ol>`; }
});

function lesson(id, part, title, idea, body, questions=[]) {
  const source=CHAPTERS.find(c=>c.id===id);
  const pages=source.html.match(/<p class="refs">.*?<\/p>/)[0].split('<br>')[0].replace(/<\/p>$/, '')+'</p>';
  chapterTr({id,part,title,idea,html:H`<h1>${title}</h1>${pages}<p class="lead">${idea}</p>${body}${questions.length ? quiz(questions):''}`});
}
const yn = ['Evet','Hayır'];
lesson('topology','Uzay','Topoloji ve homeomorfizma','Uzaklık tanımlamadan da bir noktanın çevresinden ve süreklilikten söz edebiliriz.',H`
${defn('topoloji',H`$X$ kümesinin alt kümelerinden oluşan $\tau$ ailesi, $\emptyset$ ve $X$ kümelerini içeriyor, keyfî birleşimlere ve sonlu kesişimlere kapalıysa bir topolojidir. Ailenin elemanları açık kümelerdir.`)}
${fig('topo3')}
<h2>Metrik ve Hausdorff koşulu</h2>
<p>Metrik $d$ simetriktir, negatif değildir, yalnız aynı noktalar için sıfır olur ve üçgen eşitsizliğini sağlar. $B(x,r)=\{y:d(x,y)<r\}$ açık topları bir topoloji üretir.</p>
${defn('Hausdorff uzayı',H`Her $p\ne q$ için $p\in A_p$, $q\in A_q$ olacak biçimde $A_p\cap A_q=\emptyset$ koşulunu sağlayan açık komşuluklar bulunur.`)}
${fig('hausdorff')}
<h2>Homeomorfizma</h2>
${defn('süreklilik',H`$f:X\to Y$ sürekli ise $Y$ içindeki her açığın ters görüntüsü $X$ içinde açıktır. Bu koşul aynı zamanda yeterlidir. Sürekli, bire bir, örten ve tersi sürekli olan dönüşüme <b>homeomorfizma</b> denir.`)}
${fig('homeo')}${fig('stereo')}
<h2>Topoloji sivri ucu algılar mı?</h2>
${fig('cusp')}
${warn(H`$x(u,v)=(u^2,u^3,v)$ için doğru ters $(\sqrt[3]{y},z)$ olur. $\sqrt{x}=|u|$ olduğundan işaret kaybolur. Tersin sürekli olması, parametrizasyonun her yerde düzenli olmasını gerektirmez.`)}
`,[
 [H`$[0,2\pi)$ aralığından çembere $t\mapsto(\cos t,\sin t)$ dönüşümünde hangi koşul bozulur?`,['Bire birlik','Tersin sürekliliği'],1,'Birleşme noktasına iki taraftan yaklaşırken açılar farklı uçlara gider.'],
 [H`$\{\emptyset,\{a\},\{b\},\{a,b,c\}\}$ topoloji mi?`,yn,1,H`$\{a,b\}$ birleşimi eksik.`]
]);
lesson('manifolds','Uzay','Topolojik manifoldlar','Bir noktanın çevresini büyütün. Küresel biçim farklı olsa da her nokta çevresinde aynı boyutta düz bir model bulabilir misiniz?',H`
${fig('zoom')}
${defn('topolojik manifold',H`Hausdorff bir $M$ uzayı, $\R^n$ içindeki açık kümelere homeomorf açık kümelerle sayılabilir bir örtüye sahipse $n$ boyutlu topolojik manifolddur.`)}
${ex('kesişim noktası',H`Sekiz eğrisinin kesişimini küçük bir komşuluktan çıkardığınızda dört parça kalır. Açık aralıktan bir iç nokta çıkarınca iki parça kalır. Homeomorfizma bu sayıyı değiştiremez.`)}
<h2>Çarpım manifoldları</h2>
<p>İki manifoldun yerel koordinatlarını yan yana yazınca boyutlar toplanır. Torusta iki bağımsız açı vardır.</p>${fig('glue')}`,[
 ['Çift konide tepe neden sorunludur?',['Hausdorff koşulu bozulur','Tepe çıkarılınca iki parça kalır'],1,'Delinmiş açık disk bağlantılıdır.'],
 [H`$S^2\times S^1$ kaç boyutludur?`,['2','3','6'],1,'Boyutlar toplanır.'],
 [H`$S^1$ ile $\R$ homeomorf mudur?`,yn,1,'Çember kompakttır, gerçek doğru kompakt değildir.']
]);
lesson('charts','Uzay','Harita ve atlas','Bir harita yüzeyin bir bölgesini koordinatlarla ifade eder. Atlas ise haritaların birlikte bütün uzayı örtmesini sağlar.',H`
${defn('harita',H`Defterde parametrizasyon yönünde $\psi:U\subset\R^n\to W\subset M$ kullanılır. Açık kümeler arasındaki bu homeomorfizmanın tersi $p$ noktasına $\psi^{-1}(p)$ koordinatlarını verir.`)}
${fig('sphereAtlas')}
<h2>Küreyi örtmek</h2>
${ex('üst yarımküre',H`$x^2+y^2<1$ için $\psi(x,y)=(x,y,\sqrt{1-x^2-y^2})$. Tersi son bileşeni siler. Diğer eksenlerde de iki işaret seçerek altı haritalı bir atlas elde ederiz.`)}
${note('Kuzey ve güney kutuplarından yapılan stereografik izdüşümlerle iki harita da yeterlidir.')}`,[
 ['Küreyi en az kaç harita örter?',['1','2','6'],1,'Küre kompakttır. Düzlemde boş olmayan bir açık küme kompakt olamaz.'],
 ['$y>0$ yarımküresinde hangi koordinatlar tutulur?',['$(x,y)$','$(y,z)$','$(x,z)$'],2,'Pozitif karekök ile y geri bulunur.']
]);
lesson('smooth','Düzgünlük','Diferansiyellenebilir yapı','İki harita aynı noktaya farklı koordinatlar verebilir. Kalkülüs yapabilmek için bu koordinatlar arasında düzgün geçiş isteriz.',H`
${defn('geçiş dönüşümü',H`$W_1\cap W_2$ üzerinde $\psi_2^{-1}\circ\psi_1$ dönüşümü ve tersi $C^\infty$ ise haritalar düzgün uyumludur. Uyumlu atlasın belirlediği maksimal atlas diferansiyellenebilir yapıdır.`)}
${fig('cylinder')}
<h2>Uyumluluk</h2>${fig('compat')}
<h2>Difeomorfizma</h2><p>$F(x)=x^3+ax$ grafiğini köşegene göre yansıtın. $a\ge0$ iken $F$ bir homeomorfizmadır. Tersi de düzgünse bir difeomorfizmadır.</p>
${fig('inverse')}
<p>Tersin türevi varsa $(F^{-1})'(F(x))(3x^2+a)=1$ olmalıdır. $a=0$ ve $x=0$ için bu imkânsızdır.</p>
${warn(H`$t\mapsto t^3$ düzgündür, ancak tersi sıfırda türevlenemez. Her iki yönü de kontrol edin.`)}
<h2>Altmanifold</h2>
<p>Uygun yerel koordinatlarda son $n-m$ bileşeni sıfırlamak, $m$ boyutlu bir dilim verir. Çember için $r-1=0$ koşulunu izleyin.</p>${fig('slice')}`,[
 ['Geçiş dönüşümünün tanım kümesi nedir?',['Tüm manifold','Kesişimin ilk haritadaki koordinatları'],1,'Nokta iki haritada da bulunmalıdır.'],
 ['Tek yönde düzgünlük yeterli mi?',yn,1,'Ters yönde de düzgünlük gerekir.']
]);
lesson('maps','Düzgünlük','Dönüşümler ve türev dönüşümü','Bir dönüşüm noktaları taşır. Türev dönüşümü ise bu noktalardaki hız vektörlerini taşır.',H`
${fig('doubling')}
${defn('düzgün dönüşüm',H`Koordinat haritaları $\psi$ ve $\varphi$ için $G=\varphi\circ F\circ\psi^{-1}$ yerel ifadeleri düzgünse $F$ düzgündür.`)}
<h2>Türev dönüşümü</h2>
${defn('ileri itme',H`$F_*:T_pM\to T_{F(p)}N$ lineerdir. $g$ hedefte tanımlı düzgün bir fonksiyon olmak üzere $$F_*(v_p)[g]=v_p[g\circ F].$$`)}
${fig('jacobian')}
<h2>İleri itme ve geri çekme</h2><p>$F(x,y)=(x+sy,y)$ için vektörü ileri itip hedefte ölçün. Aynı ölçümü başlangıçta nasıl yapabilirsiniz?</p>
${fig('pairing')}
$$(F^*\omega)_p(v)=\omega_{F(p)}(F_{*p}v)=\omega^\top Jv=(J^\top\omega)^\top v.$$
<p>Kovektörün katsayılarını sütun biçiminde yazarsak geri çekme $J^\top$ ile verilir. $J$ tersinir olmasa da eşitlik geçerlidir.</p>
${proof(H`$(av+bw)[g\circ F]=a v[g\circ F]+b w[g\circ F]$ eşitliği $F_*$ dönüşümünün lineerliğini verir.`)}
<p>Kaynak boyutu $m$, hedef boyutu $n$ ise Jacobi matrisi $n$ satır ve $m$ sütun içerir. Zincir kuralı $(G\circ F)_*=G_*\circ F_*$ biçimindedir.</p>`,[
 [H`$F:M^2\to N^3$ için Jacobi matrisinin boyutu nedir?`,[H`$2\times3$`,H`$3\times2$`],1,'Her çıktı için bir satır vardır.'],
 ['$F(x,y)=(x^2,y)$ ve $p=(0,1)$ için $F_*(1,0)$ nedir?',['$(0,0)$','$(1,0)$'],0,'İlk sütun bu noktada sıfırdır.']
]);
lesson('immersion','Düzgünlük','İmmersiyon, gömme ve submersiyon','Bir noktada hangi yönlerin kaybolduğunu ve hedefte hangi yönlere ulaşılabildiğini matrisin rankı gösterir.',H`
${defn('immersiyon ve gömme',H`$F:M^m\to N^n$ için her noktada $\rank F_*=m$ ise $F$ immersiyondur. Ayrıca görüntüsü üzerine homeomorfizma ise gömmedir.`)}
${fig('immersion')}${fig('sphereRank')}
<h2>Submersiyon</h2>
${defn('submersiyon',H`Her noktada $\rank F_*=n$ ise türev örtendir. Bu durumda $m\ge n$ olur. Boş olmayan $F^{-1}(q)$ liflerinin boyutu $m-n$ olur.`)}
${fig('fibre')}`,[
 ['$(t^2,t^3)$ bir immersiyon mu?',yn,1,'Sıfırda iki bileşenin de türevi sıfırdır.'],
 [H`$\R^3\to\R^2$ immersiyon olabilir mi?`,yn,1,'Rank en fazla ikidir.'],
 [H`$\R^5\to\R^2$ submersiyonunun boş olmayan liflerinin boyutu nedir?`,['2','3','7'],1,'5 − 2 = 3.']
]);
lesson('tangent','Vektörler','Teğet vektör ve teğet uzay','Aynı noktadan geçen tüm düzgün eğrilerin o noktadaki hızları teğet uzayı oluşturur.',H`
${fig('tangent')}
${defn('teğet vektör',H`$\alpha(0)=p$ için $v_p=\alpha'(0)$ vektörü bir fonksiyonun eğri boyunca değişimini ölçer. $$v_p[f]=\left.\frac{d}{dt}f(\alpha(t))\right|_{t=0}=\sum_i x_i'(0)\left.\pd{f}{x_i}\right|_p.$$`)}
${ex('defterdeki paraboloit',H`$P=(1,2,5)$ noktasında $\varphi_u=(1,0,2)$ ve $\varphi_v=(0,1,4)$ bir bazdır. Normal $N=(-2,-4,1)$ olur. Vektörlerin koşulu $-2x-4y+z=0$, $P$ noktasından geçen düzlemin denklemi $-2x-4y+z+5=0$ olur.`)}
<h2>Türev operatörü</h2>
<p>Teğet vektör lineerdir ve Leibniz kuralını sağlar. $v_p[fg]=v_p[f]g(p)+f(p)v_p[g]$. Aynı hızdaki iki eğrinin ikinci mertebeden farkları bu sonucu etkilemez.</p>
${fig('derivation')}
<h2>Koordinatlarda hız</h2>${fig('curvevel')}
<h2>Teğet demeti</h2><p>Çemberde $p=(\cos\theta,\sin\theta)$ ve $v=a(-\sin\theta,\cos\theta)$ olsun. İşaretli hızı yükseklik olarak gösterin.</p>
${fig('bundle')}
$$TM=\coprod_{p\in M}T_pM,\qquad \pi(p,v)=p.$$
<p>Her lif bir teğet uzaydır. $TM$ yerel olarak $n$ konum ve $n$ hız koordinatıyla tanımlanır. Çemberde $TS^1\cong S^1\times\R$ olur. Bir vektör alanı her liften bir nokta seçer.</p>`,[
 [H`$v=2\partial_x+3\partial_y$, $f=xy$ ve $p=(1,4)$ ise $v_p[f]$ nedir?`,['11','14','5'],0,H`$2\cdot4+3\cdot1=11$.`],
 ['Aynı noktada hızları aynı, ivmeleri farklı iki eğri aynı teğet vektörü verir mi?',yn,0,'Birinci türevler yeterlidir.']
]);
lesson('fields','Vektörler','Vektör alanları ve 1-formlar','Bir vektör alanı her noktaya bir hız atar. Bu hızla hareket ederken bir fonksiyonun nasıl değiştiğini 1-form yardımıyla ölçebiliriz.',H`
${fig('field')}
${defn('vektör alanı',H`$X:M\to TM$ düzgün ve her $p$ için $X_p\in T_pM$ ise $X$ bir vektör alanıdır. Bu alanların kümesi $\chi(M)$ ile gösterilir. $V=\sum_i v^i\dd{x_i}$ alanının bir fonksiyona etkisi $$V[f]=\sum_i v^i\pd f{x_i},\qquad V[f](p)=V_p[f].$$`)}
${ex('dönme ve radyal hareket',H`$f=(x^2+y^2)/2$ için $\nabla f=(x,y)$. Dönme alanında $V[f]=-yx+xy=0$ olur. Nokta hareket etse de merkezden uzaklığı değişmez. Aynı noktada radyal alanı seçin. Şimdi $V[f]=x^2+y^2$. Eyer alanında $f=xy$ seçince hangi nicelik sabit kalıyor?`)}
<h2>Alan silindire teğet mi?</h2><p>Defterdeki Örnek 10.2’de $V=(xz^2,xyz,y^2)$ alanını $x^2+y^2=1$ silindirine kısıtlıyoruz. Birim normal $N=(x,y,0)$ için $V_p\cdot N=x^2z^2+xy^2z$ olur. Silindir boyunca tanımlı bu alanın silindirin kendi vektör alanı olması için her noktada teğet olması gerekirdi. İki örneği karşılaştırın.</p>
${fig('restrict')}
<h2>Kovektör ve 1-form</h2>
${defn('dual uzay',H`$\omega_p:T_pM\to\R$ lineer dönüşümüne kovektör denir. Tümü $T_p^*M$ koteğet uzayını oluşturur. Her noktada düzgün biçimde bir kovektör seçmek $\omega=\sum_i a_i(x)dx_i$ biçiminde bir 1-form verir.`)}
${fig('oneform')}
${note(H`$dx_i$ vektörün $i$. bileşenini okur. $dx_i(\partial_j)=\delta_{ij}$ ve $df(X)=X[f]$. Şekildeki doğrular tam sayı seviyelerini gösterir. Uç iki doğru arasındaysa değer kesirli de olabilir. Sıfır seviyesinin ötesinde işarete dikkat edin.`)}
<h2>Dual baz</h2>
${defn('dual baz',H`$\{E_1,\ldots,E_n\}$ bazı için $\omega_i(E_j)=\delta_{ij}$ koşulunu sağlayan tek bir dual baz vardır. Böylece $\omega=\sum_i\omega(E_i)\omega_i$ olur.`)}
${fig('dual')}
${ex('standart baz',H`$\R^3$ üzerinde $f_1(a,b,c)=a$, $f_2(a,b,c)=b$, $f_3(a,b,c)=c$ standart bazın dualini oluşturur. Her biri yalnız ilgili baz vektöründe bir, diğerlerinde sıfır değerini alır.`)}`,[
 [H`$\omega=3dx-dy$ ve $v=(2,1)$ ise $\omega(v)$ nedir?`,['5','7','(6,−1)'],0,'3 × 2 − 1 = 5. Sonuç bir sayıdır.'],
 [H`$V=x\partial_x+y\partial_y$ ve $f=xy$ için $V[f]$ nedir?`,['$xy$','$2xy$','$x+y$'],1,'$xy+yx=2xy$.']
]);
lesson('tensors','Vektörler','Tensörler','Diğer değişkenler sabitken her değişkende ayrı ayrı lineer olan fonksiyonlara çok lineer fonksiyonlar denir.',H`
${fig('bilinear')}
${defn('çok lineerlik',H`Her $i$ için $$L(\ldots,au+bv,\ldots)=aL(\ldots,u,\ldots)+bL(\ldots,v,\ldots).$$ Sadece tek bir giriş değişir. Diğer bütün girişler aynı kalır.`)}
<h2>Tensör tipi</h2>
<p>Defterde $(r,s)$ yazımında önce kovaryant girişler sayılır. Bir 1-formun tipi $(1,0)$, iç çarpımın tipi $(2,0)$ olur. Vektör de $v(\alpha)=\alpha(v)$ eşitliğiyle $(0,1)$ tipinde düşünülebilir. Vektör değerli sonucu bir kovektörle eşleyince torsiyonun tipi $(2,1)$, eğriliğin tipi $(3,1)$ olur.</p>
<h2>Tensör çarpımı</h2>
${defn('tensör çarpımı',H`$(\alpha\otimes\beta)(v,w)=\alpha(v)\beta(w)$. İlk girişleri ilk çarpana, kalanları ikinci çarpana verip sonuçları çarparız. Bu işlem birleşmelidir ve toplama üzerine dağılır.`)}
${ex('sıra önemlidir',H`$v=(1,2)$ ve $w=(3,4)$ için $(dx\otimes dy)(v,w)=4$ iken $(dy\otimes dx)(v,w)=6$ olur.`)}
${fig('tensorBasis')}
${thm('baz ve boyut',H`$V_1$ ve $V_2$ uzaylarının bazları $\{\alpha_i\}$ ve $\{\beta_j\}$ ise $\{\alpha_i\otimes\beta_j\}$ çarpım uzayının bazıdır. Boyut $mn$ olur.`)}
${proof(H`Sıfır veren bir lineer birleşimi $(\alpha_k^*,\beta_l^*)$ dual baz çiftinde değerlendirince yalnız $\lambda_{kl}$ kalır. Bütün katsayılar sıfırdır. Her bilineer fonksiyon, baz çiftlerindeki değerleri katsayı alınarak bu biçimde açılır.`)}`,[
 [H`$\dim V=3$ ise $V^*\otimes V^*\otimes V$ kaç boyutludur?`,['9','27','6'],1,'Boyutlar çarpılır.'],
 ['Determinantın tipi nedir?',['$(n,0)$','$(0,n)$'],0,'Her birinde lineer olduğu n vektör alır.']
]);
lesson('flows','Hareket','Akış ve tek parametreli gruplar','Bir vektör alanı anlık hızı verir. Akış ise bir süre sonra hangi noktaya ulaşacağınızı gösterir.',H`
${fig('flow')}
${defn('integral eğrisi',H`$\gamma(0)=p$ ve $\gamma'(t)=X_{\gamma(t)}$ koşullarını sağlayan eğri için $\varphi_t(p)=\gamma(t)$ yazılır.`)}
<h2>Grup özelliği</h2>
<p>Akış tanımlı olduğu sürece $\varphi_0=\mathrm{id}$, $\varphi_s\circ\varphi_t=\varphi_{s+t}$ ve $\varphi_t^{-1}=\varphi_{-t}$ olur. Tüm zamanlar için tanımlı bir akış tek parametreli bir dönüşüm grubu verir.</p>
${ex('eyer alanı',H`$x'=x$, $y'=-y$ sisteminin çözümü $(x_0e^t,y_0e^{-t})$ olur. Çarpım $xy$ sabittir. Türev matrisinin determinantı da birdir.`)}
${thm('alanın korunması',H`$(\varphi_s)_*X_p=X_{\varphi_s(p)}$.`)}
${proof(H`Grup eşitliğinin her iki tarafında $t=0$ anında $t$ değişkenine göre türev alın.`)}`,[
 [H`$X=\partial_x$ alanının akışı hangisidir?`,['$(x+t,y)$','$(x,y+t)$'],0,'Yalnız ilk bileşenin hızı birdir.'],
 [H`$\varphi_t(x)=x+t^2$ grup özelliğini sağlar mı?`,yn,1,'$(s+t)^2$ açılımında ek $2st$ terimi vardır.']
]);
lesson('bracket','Hareket','Lie parantezi','İki alanı farklı sıralarla izleyin. Uçlar arasındaki farkın ikinci dereceden terimi Lie parantezini verir.',H`
${fig('bracket')}
${defn('Lie parantezi',H`$[X,Y][f]=X[Y[f]]-Y[X[f]]$. Yerel koordinatlarda $$[X,Y]^i=\sum_j(X^j\partial_jY^i-Y^j\partial_jX^i).$$`)}
${ex('işlem sırası',H`$X=\partial_x$, $Y=x\partial_y$ için önce sağa gitmek düşey hızı $\varepsilon$ artırır. İkinci adım $\varepsilon$ sürdüğünden uçlar arasında $\varepsilon^2$ düşey fark oluşur. Böylece $[X,Y]=\partial_y$.`)}
<h2>Jacobi özdeşliği</h2>
$$[X,[Y,Z]]+[Y,[Z,X]]+[Z,[X,Y]]=0.$$
<div data-run="jacobi"></div>
${warn(H`$[fX,gY]=fg[X,Y]+fX[g]Y-gY[f]X$. Katsayıların türevleri de ortaya çıkar. Bu nedenle Lie parantezi tensör değildir.`)}
<h2>Bağlı vektör alanları</h2>
<p>$F_*X=\widetilde X\circ F$ ise $\widetilde X[g]\circ F=X[g\circ F]$. Aynı koşulu sağlayan ikinci bir alan çifti için iki türevin farkını alırsak $F_*[X,Y]=[\widetilde X,\widetilde Y]\circ F$ elde edilir.</p>`,[
 [H`$[\partial_x,x\partial_y]$ nedir?`,['$0$',H`$\partial_y$`],1,'$x$ katsayısının türevi birdir.'],
 ['Tek bir $f$ için $[X,Y][f]=0$ olması parantezin sıfır olduğunu gösterir mi?',yn,1,'Örneğin sabit fonksiyonlarda her alan sıfır verir.']
]);
lesson('lie-derivative','Hareket','Lie türevi','Farklı noktalardaki vektörleri karşılaştırmak için akışın türeviyle aynı noktaya taşıyın.',H`
${fig('lieder')}
${defn('Lie türevi',H`$X$ alanının akışı $\varphi_t$ olsun. $$\Lie_X Y(p)=\lim_{t\to0}\frac{Y_p-(\varphi_t)_*Y_{\varphi_{-t}(p)}}{t}=[X,Y]_p.$$ Fonksiyonlar için $\Lie_Xf=X[f]$ olur.`)}
<h2>Metrik nasıl değişir?</h2>
${fig('lieMetric')}
<p>Bir 1-form için $(\Lie_X\omega)(Y)=X[\omega(Y)]-\omega([X,Y])$. Aynı kuralı metriğin iki girişine uygulayın.</p>
$$(\Lie_Xg)(Y,Z)=X[g(Y,Z)]-g([X,Y],Z)-g(Y,[X,Z]).$$
${thm('komütatör',H`$\Lie_{[X,Y]}=\Lie_X\Lie_Y-\Lie_Y\Lie_X$. Vektör alanları üzerindeki eşitlik Jacobi özdeşliğinden gelir.`)}`,[
 [H`$\Lie_X X$ nedir?`,['$X$','$0$'],1,'$[X,X]=0$.'],
 [H`$\Lie_{fX}Y$ hangisidir?`,[H`$f\Lie_XY$`,H`$f\Lie_XY-Y[f]X$`],1,'İlk girişteki katsayının türevini de hesaba katın.']
]);
lesson('connection','Eğrilik','Afin konneksiyon','Farklı teğet uzaylardaki vektörleri nasıl karşılaştıracağımızı seçmek, kovaryant türevi tanımlar.',H`
${fig('flatDiff')}
${defn('afin konneksiyon',H`$\n:\chi(M)\times\chi(M)\to\chi(M)$ her iki girişte toplamsaldır. $\n_{fX}Y=f\n_XY$ ve $\n_X(fY)=X[f]Y+f\n_XY$ kurallarını sağlar.`)}
${warn(H`Lie parantezi ilk girişte $[fX,Y]=f[X,Y]-Y[f]X$ verdiğinden bir afin konneksiyon değildir.`)}
<h2>Yüzeyde kovaryant türev</h2>
<p>Öklid uzayına gömülü yüzeyin indüklenen metriği için ortam türevinin teğet bileşenini alın. Birim normal $N$ ise $\n_XY=D_XY-\langle D_XY,N\rangle N$ olur.</p>
${fig('covder')}
<h2>Paralel taşıma</h2>
<p>Bir eğri boyunca $\n_{\dot\gamma}V=0$ ise $V$ paraleldir. Adım sayısını artırarak izdüşüm yönteminin sonucunu karşılaştırın.</p>
${fig('carry')}`,[
 [H`$\R^2$ üzerinde $X=\partial_x$, $Y=x^2\partial_y$ için standart konneksiyonda $\n_XY$ nedir?`,[H`$2x\partial_y$`,H`$x^2\partial_y$`],0,'Katsayının x yönünde türevini alın.'],
 [H`$T=0$ ve $[X,Y]=0$ ise hangi sonuç zorunludur?`,[H`$\n_XY=0$`,H`$\n_XY=\n_YX$`],1,'Torsiyon tanımında iki terimin farkı sıfır kalır.'],
 ['Hangi girişte fonksiyonun türevi ortaya çıkar?',['İlk','İkinci'],1,H`$\n_X(fY)=X[f]Y+f\n_XY$.`]
]);
lesson('curvature','Eğrilik','Torsiyon ve eğrilik','İki deney yapın. Küçük bir paralelkenar kapanıyor mu? Kapalı bir yolda taşınan vektör aynı yönde mi dönüyor?',H`
${defn('torsiyon ve eğrilik',H`$$T(X,Y)=\n_XY-\n_YX-[X,Y]$$$$R(X,Y)Z=\n_X\n_YZ-\n_Y\n_XZ-\n_{[X,Y]}Z$$ $T=0$ ise konneksiyon torsiyonsuz, $R=0$ ise düzdür.`)}
${fig('triangle')}
<h2>Aynı yüzeyde iki konneksiyon</h2>${fig('twoConn')}
<h2>Torsiyonun geometrisi</h2>${fig('torsionFlat')}
${thm('tensör özelliği',H`$T$ ve $R$ her girişte düzgün fonksiyonlar üzerinde lineerdir. Değerleri yalnız girilen vektörlerin o noktadaki değerlerine bağlıdır.`)}
${proof(H`$T(fX,Y)=f\n_XY-Y[f]X-f\n_YX-f[X,Y]+Y[f]X=fT(X,Y)$. İki türev teriminin birbirini götürmesini sağlayan terim Lie parantezidir.`)}`,[
 [H`Birim kürede açıları $90^\circ,90^\circ,60^\circ$ olan jeodezik üçgen boyunca net dönme açısının büyüklüğü nedir?`,['30°','60°','90°'],1,'Açı fazlası 240° − 180° = 60° olur.']
]);
lesson('bianchi','Eğrilik','Bianchi özdeşlikleri','Torsiyonsuz bir konneksiyonda eğrilik tensörü ve kovaryant türevi döngüsel toplam bağıntılarını sağlar.',H`
${thm('birinci Bianchi özdeşliği',H`$$R(X,Y)Z+R(Y,Z)X+R(Z,X)Y=0.$$`)}
${fig('bianchi1')}
${proof(H`Eğriliği açıp aynı dış türevli terimleri gruplayın. $\n_YZ-\n_ZY=[Y,Z]$ ile döngüsel toplam $\sum_{\rm cyc}(\n_X[Y,Z]-\n_{[Y,Z]}X)$ olur. Torsiyonsuzluğu tekrar kullanınca $\sum_{\rm cyc}[X,[Y,Z]]=0$ elde edilir.`)}
<h2>İkinci Bianchi özdeşliği</h2>
$$(\n_XR)(Y,Z)+(\n_YR)(Z,X)+(\n_ZR)(X,Y)=0.$$
${fig('cube')}
<p>Önce karşıt işaretli terimleri eşleştirin. Geriye kalan üç terimin toplamının neden sıfır olduğunu Jacobi özdeşliğiyle açıklayın.</p>
<div data-run="bianchi2"></div>`,[
 ['İlk ispatta torsiyonsuzluk kaç kez kullanıldı?',['Bir','İki'],1,'Önce içteki türevler, sonra dıştaki fark için.'],
 ['İki ispatın son adımında hangi özdeşlik var?',['Leibniz','Jacobi'],1,'Döngüsel Lie parantezlerinin toplamı sıfırdır.']
]);
lesson('so3','Ekler','SO(3) üzerinde türevler','Uzayda dönmelerin bileşkesine küçük bir dönme ekleyin. Eksenin hangi koordinat sisteminde ifade edildiğine dikkat edin.',H`
${fig('so3')}
<h2>Çarpımın türevi</h2>
<p>$R_2=R_1R_0$ olsun. Soldan küçük bir değişimi $R^+=\exp(\hat\omega)R$ biçiminde yazalım. $\hat\omega v=\omega\times v$ olur.</p>
${ex('ilk çarpılan dönüş',H`$R_0$ değişirse $R_2^+=R_1\exp(\hat\omega)R_0=\exp((R_1\omega)^\wedge)R_2$. Eksen $R_1$ ile döner. Bu koordinatlarda türev $R_1$ olur.`)}
${ex('son çarpılan dönüş',H`$R_1$ değişirse $R_2^+=\exp(\hat\omega)R_2$. Eksen değişmediği için türev $I$ olur.`)}`,[
 ['Soldan küçük değişimle hangi türev birim matristir?',[H`$\partial R_2/\partial R_0$`,H`$\partial R_2/\partial R_1$`],1,'Son dönmedeki değişim doğrudan sonuca etki eder.']
]);

CARDS=[
 ['Topoloji aksiyomları nelerdir?',H`$\emptyset,X\in\tau$. Keyfî birleşimler ve sonlu kesişimler ailede kalır.`],
 ['Homeomorfizma nedir?','Tersi de sürekli olan, sürekli, bire bir ve örten dönüşümdür.'],
 ['Topolojik manifold nedir?','Hausdorff, ikinci sayılabilir ve yerel olarak Öklid uzayına homeomorf bir uzaydır.'],
 ['Diferansiyellenebilir yapı nedir?','Düzgün geçişlere sahip maksimal atlas.'],
 ['Türev dönüşümünü tanımlayın.',H`$F_*(v)[g]=v[g\circ F]$. Lineerlik vektörün lineerliğinden gelir.`],
 ['İmmersiyon ve submersiyon nasıl ayrılır?','İlkinde türev bire bir, ikincisinde örtendir.'],
 ['Teğet vektörün iki tanımı nedir?','Bir eğrinin hızı veya bir noktada Leibniz kuralını sağlayan lineer türev operatörü.'],
 ['Tensör çarpımında boyut nasıl bulunur?','Sonlu boyutlu uzayların boyutlarını çarpın.'],
 ['Lie parantezinin yerel ifadesi nedir?','$[X,Y]=DY(X)-DX(Y)$.'],
 ['Jacobi özdeşliği nedir?','$[X,[Y,Z]]+[Y,[Z,X]]+[Z,[X,Y]]=0$.'],
 ['Akışın tersi nedir?',H`$\varphi_t^{-1}=\varphi_{-t}$.`],
 ['Lie türevi fonksiyonlara ve alanlara nasıl etki eder?',H`$\Lie_X f=X[f]$, $\Lie_XY=[X,Y]$.`],
 ['Konneksiyonun kuralları nelerdir?',H`İki girişte toplamsaldır. $\n_{fX}Y=f\n_XY$, $\n_X(fY)=X[f]Y+f\n_XY$.`],
 ['Torsiyon ve eğriliği yazın.',H`$$T(X,Y)=\n_XY-\n_YX-[X,Y]$$$$R(X,Y)Z=\n_X\n_YZ-\n_Y\n_XZ-\n_{[X,Y]}Z.$$`],
 ['Torsiyonsuz durumda Bianchi özdeşlikleri nelerdir?',H`$R(X,Y)Z$ ve $(\n_XR)(Y,Z)$ ifadelerinin döngüsel toplamları sıfırdır.`]
];
lesson('review','Ekler','Sınava hazırlık','Yanıtı açmadan önce tanımı kendi cümlelerinizle söyleyin veya formülü yazın.',H`
<div data-run="cards"></div>
<h2>Formüller</h2>
<div class="scroll"><table><tr><th>Konu</th><th>Bağıntı</th></tr>
${[
 ['smooth',H`$\psi_2^{-1}\circ\psi_1$`],['maps',H`$F_*(v_p)[g]=v_p[g\circ F]$`],
 ['immersion',H`$\dim F^{-1}(q)=m-n$ (submersiyon)`],['tangent',H`$\alpha'(0)=\sum_i x_i'(0)\partial_i$`],
 ['fields',H`$\omega_i(E_j)=\delta_{ij}$`],['tensors',H`$(f\otimes g)(v,w)=f(v)g(w)$`],
 ['flows',H`$(\varphi_s)_* X_p=X_{\varphi_s(p)}$`],['bracket',H`$[fX,gY]=fg[X,Y]+fX[g]Y-gY[f]X$`],
 ['lie-derivative',H`$\Lie_{[X,Y]}=[\Lie_X,\Lie_Y]$`],['curvature',H`$R(X,Y)Z=\n_X\n_YZ-\n_Y\n_XZ-\n_{[X,Y]}Z$`]
].map(([id,formula])=>`<tr><td><a href="#${id}">${CHAPTERS.find(c=>c.id===id).title}</a></td><td>${formula}</td></tr>`).join('')}
</table></div>
<h2>Sık yapılan hatalar</h2>
<ul><li>Her noktanın uygun bir açık komşuluğu vardır. Her açık kümenin tek harita olması gerekmez.</li>
<li>Hausdorff koşulunda iki açık komşuluğun kesişimi boş olmalıdır.</li>
<li>Katlanmış yüzeyin tersinde $u=\sqrt[3]{y}$ kullanılır.</li>
<li>Silindirde uygun açı aralığında $u=2\arctan(y/(1+x))$ kullanılır.</li>
<li>Submersiyonda $m\ge n$ gerekir. Silindirik helisin üç boyutlu uzayda eş boyutu ikidir.</li>
<li>Küre için ekvatorda tek minörle karar vermeyin.</li>
<li>Hızın katsayıları $x_i'(0)$ değerleridir.</li>
<li>Lie parantezinin çarpım kuralında iki terim toplanır. Bağlı alanlar için $\widetilde X[g]\circ F=X[g\circ F]$ olur.</li>
<li>Teğet düzlemi noktadan geçirin. Lie parantezinin ilk girişte fonksiyonlara göre lineer olmadığını hatırlayın.</li></ul>`);
