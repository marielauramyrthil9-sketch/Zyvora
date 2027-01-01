
import { useEffect } from 'react';

const rows = [
  // Navigation et accueil
  ['Publiée','Published','Publicada','Pibliye'],
  ['Auteur','Author','Autor','Otè'],
  ['Lire l’histoire','Read the story','Leer la historia','Li istwa a'],
  ["Lire l'histoire",'Read the story','Leer la historia','Li istwa a'],
  ['Explorar géneros','Explore genres','Explorar géneros','Eksplore kategori yo'],
  ['Par auteur','By author','Por autor','Dapre otè'],
  ['Romance','Romance','Romance','Romans'],
  ['Dark Romance','Dark Romance','Romance oscuro','Romans nwa'],
  ['Mystère','Mystery','Misterio','Mistè'],
  ['Action','Action','Acción','Aksyon'],
  ['Fantastique','Fantasy','Fantasía','Fantazi'],
  ['Science-fiction','Science Fiction','Ciencia ficción','Syans fiksyon'],
  ['BL','BL','BL','BL'],
  ['LGBTQ+','LGBTQ+','LGBTQ+','LGBTQ+'],
  ['Aventure','Adventure','Aventura','Avanti'],
  ['Horreur','Horror','Terror','Laterè'],
  ['Drame','Drama','Drama','Dram'],
  ['Jeunesse','Young Adult','Juvenil','Jèn'],
  ['Accueil','Home','Inicio','Akèy'],
  ['Découvrir','Discover','Descubrir','Dekouvri'],
  ['Bibliothèque','Library','Biblioteca','Bibliyotèk'],
  ['Écrire','Write','Escribir','Ekri'],
  ['Profil','Profile','Perfil','Pwofil'],
  ['Paramètres','Settings','Configuración','Paramèt'],
  ['Messages','Messages','Mensajes','Mesaj'],
  ['Centre d’aide','Help Center','Centro de ayuda','Sant èd'],
  ['Règles et politiques','Rules and Policies','Reglas y políticas','Règ ak règleman'],
  ['UN ESPACE POUR LES HISTOIRES QUI RESTENT','A SPACE FOR STORIES THAT STAY','UN ESPACIO PARA HISTORIAS QUE PERDURAN','YON ESPAS POU ISTWA KI RETE'],
  ['SÉLECTION ZYVORA','ZYVORA SELECTION','SELECCIÓN ZYVORA','SELEKSYON ZYVORA'],
  ['À LA UNE','FEATURED','DESTACADO','AN VEDET'],
  ['À DÉCOUVRIR','DISCOVER','PARA DESCUBRIR','POU DEKOUVRI'],
  ['Des histoires pour toi','Stories for you','Historias para ti','Istwa pou ou'],
  ['Tout voir','See all','Ver todo','Gade tout'],
  ['REPRENDRE TON TRAVAIL','CONTINUE YOUR WORK','CONTINUAR TU TRABAJO','KONTINYE TRAVAY OU'],
  ['Mes histoires','My stories','Mis historias','Istwa mwen yo'],
  ['CHOISIS TON AMBIANCE','CHOOSE YOUR MOOD','ELIGE TU AMBIENTE','CHWAZI ANBYANS OU'],
  ['Explorer les genres','Explore genres','Explorar géneros','Eksplore kategori yo'],
  ['TON HISTOIRE A SA PLACE ICI','YOUR STORY BELONGS HERE','TU HISTORIA TIENE UN LUGAR AQUÍ','ISTWA OU GEN PLAS LI ISIT'],
  ['Le prochain univers pourrait être le tien.','The next world could be yours.','El próximo universo podría ser tuyo.','Pwochen linivè a kapab pou ou.'],
  ['Crée ton histoire, façonne tes personnages et partage ton imagination.','Create your story, shape your characters and share your imagination.','Crea tu historia, da forma a tus personajes y comparte tu imaginación.','Kreye istwa ou, fòme pèsonaj ou yo epi pataje imajinasyon ou.'],
  ['Ouvrir mon espace d’écriture','Open my writing space','Abrir mi espacio de escritura','Louvri espas ekriti mwen'],
  ["Ouvrir mon espace d'écriture",'Open my writing space','Abrir mi espacio de escritura','Louvri espas ekriti mwen'],
  ['TROUVE TON PROCHAIN COUP DE CŒUR','FIND YOUR NEXT FAVORITE','ENCUENTRA TU PRÓXIMA HISTORIA FAVORITA','JWENN PW OCHEN ISTWA OU PRAL RENMEN AN'],
  ['Ma bibliothèque','My Library','Mi biblioteca','Bibliyotèk mwen'],
  ['Tes histoires enregistrées et tes lectures en cours.','Your saved stories and current reads.','Tus historias guardadas y lecturas actuales.','Istwa ou anrejistre yo ak sa w ap li kounye a.'],
  ['Ta bibliothèque est vide. Découvre une histoire et ajoute-la ici.','Your library is empty. Discover a story and add it here.','Tu biblioteca está vacía. Descubre una historia y añádela aquí.','Bibliyotèk ou vid. Dekouvri yon istwa epi ajoute l la.'],
  ['Aucun livre ne correspond à cette recherche.','No books match this search.','Ningún libro coincide con esta búsqueda.','Pa gen liv ki koresponn ak rechèch sa a.'],
  ['Rechercher un livre, un auteur, un genre...','Search for a book, author or genre...','Buscar un libro, autor o género...','Chèche yon liv, yon otè oswa yon kategori...'],
  ['Rechercher une histoire...','Search for a story...','Buscar una historia...','Chèche yon istwa...'],

  // Écriture et manuscrits
  ['TON ESPACE CRÉATIF','YOUR CREATIVE SPACE','TU ESPACIO CREATIVO','ESPAS KREYATIF OU'],
  ['Retrouve tes brouillons, continue tes chapitres ou publie ton manuscrit.','Find your drafts, continue your chapters or publish your manuscript.','Encuentra tus borradores, continúa tus capítulos o publica tu manuscrito.','Jwenn bouyon ou yo, kontinye chapit ou yo oswa pibliye maniskri ou.'],
  ['Toutes','All','Todas','Tout'],
  ['Brouillons','Drafts','Borradores','Bouyon'],
  ['Publiées','Published','Publicadas','Pibliye'],
  ['PUBLIÉE','PUBLISHED','PUBLICADA','PIBLIYE'],
  ['BROUILLON','DRAFT','BORRADOR','BOUYON'],
  ['Nouvelle histoire','New story','Nueva historia','Nouvo istwa'],
  ['Continuer à écrire','Continue writing','Continuar escribiendo','Kontinye ekri'],
  ['Remettre en brouillon','Move back to drafts','Volver a borrador','Remete nan bouyon'],
  ['Créer une histoire','Create a story','Crear una historia','Kreye yon istwa'],
  ['NOUVEAU MANUSCRIT','NEW MANUSCRIPT','NUEVO MANUSCRITO','NOUVO MANISKRI'],
  ['Les informations du livre','Book information','Información del libro','Enfòmasyon sou liv la'],
  ['Titre','Title','Título','Tit'],
  ['Le titre de ton histoire','Your story title','El título de tu historia','Tit istwa ou'],
  ['Genre','Genre','Género','Kategori'],
  ['Description','Description','Descripción','Deskripsyon'],
  ['Présente ton histoire en quelques lignes.','Introduce your story in a few lines.','Presenta tu historia en unas líneas.','Prezante istwa ou an kèk liy.'],
  ['Couverture du livre','Book cover','Portada del libro','Kouvèti liv la'],
  ['JPG, PNG ou WebP · 5 Mo maximum.','JPG, PNG or WebP · 5 MB maximum.','JPG, PNG o WebP · 5 MB máximo.','JPG, PNG oswa WebP · 5 MB maksimòm.'],
  ['Création...','Creating...','Creando...','Ap kreye...'],
  ['Créer le brouillon et écrire','Create draft and write','Crear borrador y escribir','Kreye bouyon an epi ekri'],
  ['MON MANUSCRIT','MY MANUSCRIPT','MI MANUSCRITO','MANISKRI MWEN'],
  ['Chapitres','Chapters','Capítulos','Chapit'],
  ['Ajouter un chapitre','Add a chapter','Añadir un capítulo','Ajoute yon chapit'],
  ['ÉDITION DU MANUSCRIT','MANUSCRIPT EDITING','EDICIÓN DEL MANUSCRITO','MODIFIKASYON MANISKRI A'],
  ['Modifier le chapitre','Edit chapter','Editar capítulo','Modifye chapit la'],
  ['Nouveau chapitre','New chapter','Nuevo capítulo','Nouvo chapit'],
  ['Titre du chapitre','Chapter title','Título del capítulo','Tit chapit la'],
  ['Numéro','Number','Número','Nimewo'],
  ['Ton texte','Your text','Tu texto','Tèks ou'],
  ['Écris ici. Ton chapitre sera conservé quand tu appuieras sur Enregistrer.','Write here. Your chapter will be saved when you press Save.','Escribe aquí. Tu capítulo se guardará cuando pulses Guardar.','Ekri isit la. Chapit ou a ap konsève lè ou peze Anrejistre.'],
  ['Enregistre régulièrement','Save regularly','Guarda regularmente','Anrejistre regilyèman'],
  ['Enregistrer le chapitre','Save chapter','Guardar capítulo','Anrejistre chapit la'],
  ['Publier l’histoire','Publish story','Publicar historia','Pibliye istwa a'],
  ['Supprimer','Delete','Eliminar','Efase'],
  ['Modifier','Edit','Editar','Modifye'],
  ['Annuler','Cancel','Cancelar','Anile'],
  ['Enregistrer','Save','Guardar','Anrejistre'],
  ['Publier','Publish','Publicar','Pibliye'],
  ['Histoire publiée !','Story published!','¡Historia publicada!','Istwa a pibliye!'],
  ['Histoire supprimée.','Story deleted.','Historia eliminada.','Istwa a efase.'],
  ['Brouillon créé. Tu peux commencer ton chapitre 1.','Draft created. You can start chapter 1.','Borrador creado. Puedes comenzar el capítulo 1.','Bouyon an kreye. Ou kapab kòmanse premye chapit la.'],
  ['Chapitre sauvegardé. Tu peux revenir plus tard : il restera dans ce livre.','Chapter saved. You can return later; it will remain in this book.','Capítulo guardado. Puedes volver más tarde; permanecerá en este libro.','Chapit la anrejistre. Ou kapab retounen pita; l ap rete nan liv sa a.'],
  ['Aucun chapitre disponible pour le moment.','No chapters available at the moment.','No hay capítulos disponibles por el momento.','Pa gen chapit ki disponib pou kounye a.'],

  // Lecture, bibliothèque et commentaires
  ['Retour','Back','Volver','Retounen'],
  ['Tous les chapitres','All chapters','Todos los capítulos','Tout chapit yo'],
  ['Ajouter à ma bibliothèque','Add to my library','Añadir a mi biblioteca','Ajoute nan bibliyotèk mwen'],
  ['Dans ma bibliothèque','In my library','En mi biblioteca','Nan bibliyotèk mwen'],
  ['Retirer','Remove','Quitar','Retire'],
  ['Contacter l’auteur','Contact the author','Contactar al autor','Kontakte otè a'],
  ['Proposer un sponsoring','Suggest sponsorship','Proponer patrocinio','Pwopoze patenarya'],
  ['Commentaires','Comments','Comentarios','Kòmantè'],
  ['Écris ton commentaire...','Write your comment...','Escribe tu comentario...','Ekri kòmantè ou...'],
  ['Commenter','Comment','Comentar','Kòmante'],
  ['Aucun commentaire pour le moment. Sois le premier à commenter !','No comments yet. Be the first to comment!','Todavía no hay comentarios. ¡Sé el primero en comentar!','Pa gen kòmantè pou kounye a. Se ou ki ka premye moun ki kòmante!'],
  ['Tu es à jour : aucun autre chapitre pour le moment.','You are up to date: no more chapters for now.','Estás al día: no hay más capítulos por ahora.','Ou rive nan dènye chapit la pou kounye a.'],

  // Messagerie
  ['BOÎTE DE MESSAGERIE ZYVORA','ZYVORA MESSAGE CENTER','BUZÓN DE MENSAJES ZYVORA','BWAT MESAJ ZYVORA'],
  ['Proposition de sponsoring','Sponsorship proposal','Propuesta de patrocinio','Pwopozisyon patenarya'],
  ['Nouveau message','New message','Nuevo mensaje','Nouvo mesaj'],
  ['Ton message sera envoyé directement dans la boîte de réception du destinataire.','Your message will be sent directly to the recipient’s inbox.','Tu mensaje se enviará directamente a la bandeja de entrada del destinatario.','Mesaj ou a ap voye dirèkteman nan bwat resepsyon moun k ap resevwa l la.'],
  ['Objet','Subject','Asunto','Sijè'],
  ['Objet du message','Message subject','Asunto del mensaje','Sijè mesaj la'],
  ['Message','Message','Mensaje','Mesaj'],
  ['Écris ton message ici...','Write your message here...','Escribe tu mensaje aquí...','Ekri mesaj ou isit la...'],
  ['Envoi...','Sending...','Enviando...','Ap voye...'],
  ['Envoyer le message','Send message','Enviar mensaje','Voye mesaj la'],
  ['ÉCHANGES PRIVÉS','PRIVATE MESSAGES','MENSAJES PRIVADOS','MESAJ PRIVE'],
  ['Reçus','Received','Recibidos','Resevwa'],
  ['Envoyés','Sent','Enviados','Voye'],
  ['Toutes','All','Todas','Tout'],
  ['Brouillons','Drafts','Borradores','Bouyon'],
  ['Actualiser','Refresh','Actualizar','Rafrechi'],
  ['MESSAGE','MESSAGE','MENSAJE','MESAJ'],
  ['(Sans objet)','(No subject)','(Sin asunto)','(San sijè)'],
  ['Envoyé par toi','Sent by you','Enviado por ti','Se ou ki voye l'],
  ['Reçu dans ta boîte','Received in your inbox','Recibido en tu bandeja','Resevwa nan bwat ou'],
  ['Répondre','Reply','Responder','Reponn'],
  ['Non lu','Unread','No leído','Pa li'],

  // Compteurs de messagerie et d'écriture
  ['Reçus (1)','Received (1)','Recibidos (1)','Resevwa (1)'],
  ['Envoyés (1)','Sent (1)','Enviados (1)','Voye (1)'],
  ['Toutes (1)','All (1)','Todas (1)','Tout (1)'],
  ['Brouillons (0)','Drafts (0)','Borradores (0)','Bouyon (0)'],
  ['Publiées (1)','Published (1)','Publicadas (1)','Pibliye (1)'],
  ['Ton histoire','Your story','Tu historia','Istwa ou'],

  // Textes complets des règles de ZYVORA
  ['Les insultes ciblées, le harcèlement, les menaces, la discrimination et la divulgation d’informations privées sans autorisation ne sont pas acceptés.',
   'Targeted insults, harassment, threats, discrimination and sharing private information without permission are not allowed.',
   'No se permiten los insultos dirigidos, el acoso, las amenazas, la discriminación ni la divulgación de información privada sin autorización.',
   'Nou pa aksepte jouman ki vize yon moun, arasman, menas, diskriminasyon oswa pataj enfòmasyon prive san pèmisyon.'],

  ['Publie uniquement des textes, images et couvertures que tu as créés ou que tu as le droit d’utiliser. Ne copie pas le travail d’un autre auteur en prétendant qu’il est tien.',
   'Only publish texts, images and covers that you created or have permission to use. Do not copy another author’s work and claim it as your own.',
   'Publica únicamente textos, imágenes y portadas que hayas creado o que tengas derecho a utilizar. No copies el trabajo de otro autor haciéndolo pasar por tuyo.',
   'Pibliye sèlman tèks, imaj ak kouvèti ou kreye oswa ou gen dwa itilize. Pa kopye travay yon lòt otè pou fè kwè se travay pa ou.'],

  ['Présente honnêtement le genre et la nature de ton histoire. Les contenus sensibles doivent être signalés clairement. N’utilise pas ZYVORA pour publier des contenus illégaux ou menacer quelqu’un.',
   'Describe the genre and nature of your story honestly. Sensitive content must be clearly labelled. Do not use ZYVORA to publish illegal content or threaten anyone.',
   'Presenta honestamente el género y la naturaleza de tu historia. El contenido sensible debe indicarse claramente. No utilices ZYVORA para publicar contenido ilegal ni amenazar a nadie.',
   'Prezante jan ak nati istwa ou avèk onètete. Fòk ou make kontni sansib yo byen klè. Pa itilize ZYVORA pou pibliye kontni ilegal oswa menase pèsonn.'],

  ['Les messages doivent rester respectueux. Les propositions de partenariat doivent être honnêtes et préciser les attentes. Ne partage jamais tes mots de passe, codes de connexion ou informations bancaires dans une conversation.',
   'Messages must remain respectful. Partnership proposals must be honest and clearly state expectations. Never share your passwords, login codes or banking information in a conversation.',
   'Los mensajes deben ser respetuosos. Las propuestas de colaboración deben ser honestas y especificar las expectativas. Nunca compartas tus contraseñas, códigos de acceso ni información bancaria en una conversación.',
   'Mesaj yo dwe rete respekte moun. Pwopozisyon patenarya yo dwe onèt epi esplike sa chak moun ap atann. Pa janm pataje modpas, kòd koneksyon oswa enfòmasyon labank ou nan yon konvèsasyon.'],

  ['ZYVORA se réserve le droit d’examiner les signalements et de limiter les contenus ou comptes qui enfreignent les règles, selon les moyens disponibles.',
   'ZYVORA reserves the right to review reports and restrict content or accounts that violate the rules, depending on available resources.',
   'ZYVORA se reserva el derecho de revisar las denuncias y limitar el contenido o las cuentas que infrinjan las reglas, según los medios disponibles.',
   'ZYVORA rezève dwa pou egzamine plent yo epi limite kontni oswa kont ki pa respekte règ yo, selon mwayen ki disponib.'],

  ['Ces règles constituent une première base et pourront être mises à jour. L’utilisation de la plateforme implique le respect des règles en vigueur.',
   'These rules are an initial foundation and may be updated. Using the platform means agreeing to follow the current rules.',
   'Estas reglas constituyen una base inicial y podrán actualizarse. El uso de la plataforma implica respetar las reglas vigentes.',
   'Règ sa yo se yon premye baz epi yo kapab chanje. Lè ou itilize platfòm nan, sa vle di ou dakò respekte règ ki an vigè yo.'],

  // Centre d'aide et règles
  ['ASSISTANCE ZYVORA','ZYVORA SUPPORT','ASISTENCIA ZYVORA','ASISTANS ZYVORA'],
  ['Quelques repères pour utiliser la plateforme.','Some tips for using the platform.','Algunas indicaciones para usar la plataforma.','Men kèk konsèy pou itilize platfòm nan.'],
  ['Lire une histoire','Read a story','Leer una historia','Li yon istwa'],
  ['Ouvre Découvrir, choisis une histoire puis sélectionne un chapitre. Ajoute-la à ta bibliothèque pour la retrouver plus facilement.','Open Discover, choose a story and select a chapter. Add it to your library to find it easily later.','Abre Descubrir, elige una historia y selecciona un capítulo. Añádela a tu biblioteca para encontrarla fácilmente.','Louvri Dekouvri, chwazi yon istwa epi chwazi yon chapit. Ajoute l nan bibliyotèk ou pou w jwenn li pi fasil.'],
  ['Écrire et continuer','Write and continue','Escribir y continuar','Ekri epi kontinye'],
  ['Dans Écrire, crée une histoire. Pour reprendre un manuscrit, ouvre-le avec « Continuer à écrire ». Enregistre chaque chapitre dans le même livre.','In Write, create a story. To resume a manuscript, open it with “Continue writing”. Save each chapter in the same book.','En Escribir, crea una historia. Para continuar un manuscrito, ábrelo con «Continuar escribiendo». Guarda cada capítulo en el mismo libro.','Nan Ekri, kreye yon istwa. Pou reprann yon maniskri, ouvri li ak «Kontinye ekri». Anrejistre chak chapit nan menm liv la.'],
  ['Messages privés','Private messages','Mensajes privados','Mesaj prive'],
  ['Depuis une histoire, utilise « Contacter l’auteur ». Les réponses et les messages reçus se trouvent dans Messages.','From a story, use “Contact the author”. Replies and received messages are in Messages.','Desde una historia, usa «Contactar al autor». Las respuestas y mensajes recibidos están en Mensajes.','Nan yon istwa, itilize «Kontakte otè a». Repons ak mesaj ou resevwa yo nan Mesaj.'],
  ['Sponsoring','Sponsorship','Patrocinio','Patenarya'],
  ['Une personne intéressée par un partenariat peut envoyer une proposition à l’auteur depuis la page de son histoire. Les conditions doivent être discutées clairement entre les parties.','Anyone interested in a partnership can send a proposal to the author from the story page. Terms should be discussed clearly by both parties.','Una persona interesada en una colaboración puede enviar una propuesta al autor desde la página de la historia. Ambas partes deben discutir claramente las condiciones.','Yon moun ki enterese nan yon patenarya kapab voye yon pwopozisyon bay otè a depi paj istwa a. Toude pati yo dwe diskite kondisyon yo klèman.'],
  ['Supprimer une histoire','Delete a story','Eliminar una historia','Efase yon istwa'],
  ['Dans Écrire, retrouve ton histoire puis appuie sur « Supprimer ». La suppression du livre et de ses chapitres est définitive.','In Write, find your story and press “Delete”. Deleting the book and its chapters is permanent.','En Escribir, busca tu historia y pulsa «Eliminar». La eliminación del libro y sus capítulos es definitiva.','Nan Ekri, jwenn istwa ou epi peze «Efase». Lè ou efase liv la ak chapit li yo, sa definitif.'],
  ['Besoin d’aide ?','Need help?','¿Necesitas ayuda?','Ou bezwen èd?'],
  ['Le centre d’aide de ZYVORA sera enrichi au fur et à mesure du développement. Ne partage jamais ton mot de passe avec quelqu’un.','The ZYVORA Help Center will grow as development continues. Never share your password with anyone.','El Centro de ayuda de ZYVORA se ampliará a medida que avance el desarrollo. Nunca compartas tu contraseña.','Sant èd ZYVORA a ap vin pi konplè pandan devlopman an ap kontinye. Pa janm pataje modpas ou ak pèsonn.'],
  ['COMMUNAUTÉ ET CONFIANCE','COMMUNITY AND TRUST','COMUNIDAD Y CONFIANZA','KOMINOTE AK KONFYANS'],
  ['Version initiale des règles de la communauté ZYVORA. Elles seront précisées avant l’ouverture publique complète.','Initial version of the ZYVORA community rules. They will be refined before the full public launch.','Versión inicial de las reglas de la comunidad ZYVORA. Se precisarán antes del lanzamiento público completo.','Premye vèsyon règ kominote ZYVORA yo. N ap presize yo anvan platfòm nan ouvri nèt pou piblik la.'],
  ['1. Respect de la communauté','1. Respect the community','1. Respeto a la comunidad','1. Respekte kominote a'],
  ['2. Droits d’auteur','2. Copyright','2. Derechos de autor','2. Dwa otè'],
  ['3. Contenus et sécurité','3. Content and safety','3. Contenido y seguridad','3. Kontni ak sekirite'],
  ['4. Messages et sponsoring','4. Messages and sponsorship','4. Mensajes y patrocinio','4. Mesaj ak patenarya'],
  ['5. Modération','5. Moderation','5. Moderación','5. Moderasyon'],
  ['6. Évolution des règles','6. Rule updates','6. Cambios en las reglas','6. Chanjman nan règ yo'],

  // Connexion et profil
  ['BIENVENUE DANS TON UNIVERS','WELCOME TO YOUR WORLD','BIENVENIDO A TU UNIVERSO','BYENVENI NAN LINIVÈ OU'],
  ['Ravi de te revoir.','Welcome back.','Qué bueno verte de nuevo.','Kontan wè ou ankò.'],
  ['Rejoins ZYVORA.','Join ZYVORA.','Únete a ZYVORA.','Vin jwenn ZYVORA.'],
  ['Connecte-toi pour retrouver tes histoires.','Log in to find your stories.','Inicia sesión para encontrar tus historias.','Konekte pou jwenn istwa ou yo.'],
  ['Crée ton compte lecteur et auteur.','Create your reader and author account.','Crea tu cuenta de lector y autor.','Kreye kont ou kòm lektè ak otè.'],
  ['Nom affiché','Display name','Nombre visible','Non ki parèt la'],
  ['Ton nom ou pseudo','Your name or nickname','Tu nombre o apodo','Non ou oswa tinon ou'],
  ['E-mail','Email','Correo electrónico','Imèl'],
  ['Mot de passe','Password','Contraseña','Modpas'],
  ['8 caractères minimum','At least 8 characters','Mínimo 8 caracteres','Omwen 8 karaktè'],
  ['Patiente...','Please wait...','Espera...','Tanpri tann...'],
  ['Se connecter','Log in','Iniciar sesión','Konekte'],
  ['Créer mon compte','Create my account','Crear mi cuenta','Kreye kont mwen'],
  ['Pas encore de compte ? Inscris-toi','No account yet? Sign up','¿Aún no tienes cuenta? Regístrate','Ou poko gen kont? Enskri'],
  ['Déjà membre ? Connecte-toi','Already a member? Log in','¿Ya eres miembro? Inicia sesión','Ou deja manm? Konekte'],
  ['Membre ZYVORA','ZYVORA Member','Miembro de ZYVORA','Manm ZYVORA'],
  ['MEMBRE ZYVORA','ZYVORA MEMBER','MIEMBRO DE ZYVORA','MANM ZYVORA'],
  ['Mise à jour de la photo...','Updating photo...','Actualizando foto...','Ap mete foto a ajou...'],
  ['Supprimer la photo','Delete photo','Eliminar foto','Efase foto a'],
  ['HISTOIRES','STORIES','HISTORIAS','ISTWA'],
  ['BIBLIOTHÈQUE','LIBRARY','BIBLIOTECA','BIBLIYOTÈK'],
  ['CONVERSATIONS','CONVERSATIONS','CONVERSACIONES','KONVÈSASYON'],
  ['À PROPOS','ABOUT','ACERCA DE','KONSÈNAN'],
  ['À propos','About','Acerca de','Konsènan'],
  ['Aucune présentation pour le moment.','No bio yet.','Todavía no hay presentación.','Pa gen prezantasyon pou kounye a.'],
  ['Aucune histoire pour le moment.','No stories yet.','Todavía no hay historias.','Pa gen istwa pou kounye a.'],
  ['Aucune histoire enregistrée dans ta bibliothèque.','No stories saved in your library.','No hay historias guardadas en tu biblioteca.','Pa gen istwa ki anrejistre nan bibliyotèk ou.'],
  ['Créer ma première histoire','Create my first story','Crear mi primera historia','Kreye premye istwa mwen'],
  ['Découvrir des histoires','Discover stories','Descubrir historias','Dekouvri istwa'],
  ['Ouvrir la messagerie','Open messages','Abrir mensajes','Louvri mesaj yo'],
  ['Accéder à mes conversations','Open my conversations','Acceder a mis conversaciones','Ale nan konvèsasyon mwen yo'],
  ['Non lus','Unread','No leídos','Pa li'],
  ['Les histoires nous rapprochent.','Stories bring us closer.','Las historias nos acercan.','Istwa yo fè nou vin pi pwòch.'],
  ['Se déconnecter','Log out','Cerrar sesión','Dekonekte'],
  ['Ouvrir le menu','Open menu','Abrir menú','Louvri meni an'],
  ['Ouvrir les paramètres','Open settings','Abrir configuración','Louvri paramèt yo'],

  // Paramètres
  ['TON ESPACE PERSONNEL','YOUR PERSONAL SPACE','TU ESPACIO PERSONAL','ESPAS PÈSONÈL OU'],
  ['Gère ton compte et personnalise ton expérience ZYVORA.','Manage your account and personalize your ZYVORA experience.','Administra tu cuenta y personaliza tu experiencia en ZYVORA.','Jere kont ou epi pèsonalize eksperyans ZYVORA ou.'],
  ['PROFIL & COMPTE','PROFILE & ACCOUNT','PERFIL Y CUENTA','PWO FIL AK KONT'],
  ['Profil et informations personnelles','Profile and personal information','Perfil e información personal','Pwofil ak enfòmasyon pèsonèl'],
  ['Retrouver ton profil ZYVORA','View your ZYVORA profile','Ver tu perfil de ZYVORA','Gade pwofil ZYVORA ou'],
  ['Sécurité du compte','Account security','Seguridad de la cuenta','Sekirite kont lan'],
  ['Informations sur la sécurité','Security information','Información de seguridad','Enfòmasyon sou sekirite'],
  ['PRÉFÉRENCES','PREFERENCES','PREFERENCIAS','PREFERANS'],
  ['Notifications','Notifications','Notificaciones','Notifikasyon'],
  ['Activer les notifications','Enable notifications','Activar notificaciones','Aktive notifikasyon yo'],
  ['Préférences de lecture','Reading preferences','Preferencias de lectura','Preferans lekti'],
  ['Taille du texte, espacement et fond','Text size, spacing and background','Tamaño del texto, espaciado y fondo','Gwosè tèks, espas ak koulè fon'],
  ['Mode sombre','Dark mode','Modo oscuro','Mòd nwa'],
  ['Le mode sombre est activé','Dark mode is enabled','El modo oscuro está activado','Mòd nwa a aktive'],
  ['Le mode clair est activé','Light mode is enabled','El modo claro está activado','Mòd klè a aktive'],
  ['Activé','Enabled','Activado','Aktive'],
  ['Désactivé','Disabled','Desactivado','Dezaktive'],
  ['Personnaliser le thème','Customize theme','Personalizar el tema','Pèsonalize tèm nan'],
  ['Choisir les couleurs de ZYVORA','Choose ZYVORA colors','Elegir los colores de ZYVORA','Chwazi koulè ZYVORA yo'],
  ['Langue de l’application','App language','Idioma de la aplicación','Lang aplikasyon an'],
  ['Langue actuelle','Current language','Idioma actual','Lang aktyèl la'],
  ['CONFIDENTIALITÉ & SÉCURITÉ','PRIVACY & SECURITY','PRIVACIDAD Y SEGURIDAD','VI PRIVE AK SEKIRITE'],
  ['Confidentialité','Privacy','Privacidad','Vi prive'],
  ['Gérer les préférences de confidentialité','Manage privacy preferences','Gestionar las preferencias de privacidad','Jere preferans vi prive yo'],
  ['Comptes mis en sourdine','Muted accounts','Cuentas silenciadas','Kont ou mete sou silans'],
  ['Informations sur les comptes masqués','Information about muted accounts','Información sobre cuentas silenciadas','Enfòmasyon sou kont ou kache yo'],
  ['Comptes bloqués','Blocked accounts','Cuentas bloqueadas','Kont ou bloke yo'],
  ['Informations sur les comptes bloqués','Information about blocked accounts','Información sobre cuentas bloqueadas','Enfòmasyon sou kont ou bloke yo'],
  ['ABONNEMENTS','SUBSCRIPTIONS','SUSCRIPCIONES','ABÒNMAN'],
  ['Abonnement Premium','Premium subscription','Suscripción Premium','Abònman Premium'],
  ['Découvrir les avantages Premium','Discover Premium benefits','Descubrir las ventajas Premium','Dekouvri avantaj Premium yo'],
  ['À propos de ZYVORA','About ZYVORA','Acerca de ZYVORA','Konsènan ZYVORA'],
  ['YOUR STORY. YOUR WORLD.','YOUR STORY. YOUR WORLD.','YOUR STORY. YOUR WORLD.','ISTWA OU. MOND OU.'],
  ['Obtenir de l’aide','Get help','Obtener ayuda','Jwenn èd'],
  ['Consulter les règles','View the rules','Consultar las reglas','Gade règ yo'],
  ['SESSION','SESSION','SESIÓN','SESYON'],
  ['Fermer ta session ZYVORA','Log out of your ZYVORA session','Cerrar tu sesión de ZYVORA','Fèmen sesyon ZYVORA ou'],
  ['Retour aux paramètres','Back to settings','Volver a configuración','Retounen nan paramèt yo'],
  ['Taille du texte','Text size','Tamaño del texto','Gwosè tèks la'],
  ['Ajuste le confort de lecture.','Adjust your reading comfort.','Ajusta la comodidad de lectura.','Ajiste konfò lekti a.'],
  ['Diminuer la taille du texte','Decrease text size','Reducir el tamaño del texto','Diminye gwosè tèks la'],
  ['Augmenter la taille du texte','Increase text size','Aumentar el tamaño del texto','Ogmante gwosè tèks la'],
  ['Espacement des lignes','Line spacing','Espaciado entre líneas','Espas ant liy yo'],
  ['Serré','Compact','Compacto','Rasanble'],
  ['Normal','Normal','Normal','Nòmal'],
  ['Aéré','Spacious','Espacioso','Laj'],
  ['Fond de lecture','Reading background','Fondo de lectura','Koulè fon lekti a'],
  ['Crème papier','Paper cream','Crema papel','Koulè papye krèm'],
  ['Blanc','White','Blanco','Blan'],
  ['Sombre','Dark','Oscuro','Nwa'],
  ['Aperçu de lecture','Reading preview','Vista previa de lectura','Aperçu lekti'],
  ['Chaque histoire commence par une page blanche. À toi d’y écrire ton propre univers.','Every story begins with a blank page. Write your own world on it.','Cada historia comienza con una página en blanco. Escribe tu propio universo.','Chak istwa kòmanse ak yon paj blan. Se ou menm ki pou ekri pwòp linivè pa ou ladan l.'],
  ['Choisis l’ambiance visuelle de ton espace ZYVORA.','Choose the visual atmosphere of your ZYVORA space.','Elige el ambiente visual de tu espacio ZYVORA.','Chwazi aparans vizyèl espas ZYVORA ou.'],
  ['Prune profond','Deep plum','Ciruela profunda','Prin fonse'],
  ['Bordeaux','Burgundy','Burdeos','Bòdo'],
  ['Nuit élégante','Elegant night','Noche elegante','Nwit elegant'],
  ['Prune profond, crème papier et or doux','Deep plum, paper cream and soft gold','Ciruela profunda, crema papel y oro suave','Prin fonse, krèm papye ak lò dous'],
  ['Bordeaux chaleureux et or','Warm burgundy and gold','Burdeos cálido y oro','Bòdo cho ak lò'],
  ['Bleu nuit et tons doux','Midnight blue and soft tones','Azul noche y tonos suaves','Ble maren ak koulè dous'],
  ['Apparence','Appearance','Apariencia','Aparans'],
  ['Mode clair','Light mode','Modo claro','Mòd klè'],
  ['Ta confidentialité compte.','Your privacy matters.','Tu privacidad es importante.','Vi prive ou enpòtan.'],
  ['Masquer les aperçus de lecture','Hide reading previews','Ocultar vistas previas de lectura','Kache aperçu lekti yo'],
  ['ZYVORA Premium','ZYVORA Premium','ZYVORA Premium','ZYVORA Premium'],
  ['Une expérience enrichie pour les lecteurs et les auteurs.','An enhanced experience for readers and authors.','Una experiencia mejorada para lectores y autores.','Yon pi bon eksperyans pou lektè ak otè.'],
  ['Les avantages prévus','Planned benefits','Ventajas previstas','Avantaj ki prevwa yo'],
  ['Personnalisation avancée de l’expérience.','Advanced experience customization.','Personalización avanzada de la experiencia.','Plis opsyon pou pèsonalize eksperyans ou.'],
  ['Options supplémentaires pour les auteurs.','Additional options for authors.','Opciones adicionales para autores.','Plis opsyon pou otè yo.'],
  ['Fonctionnalités exclusives de lecture.','Exclusive reading features.','Funciones exclusivas de lectura.','Fonksyon espesyal pou lekti.'],
  ['Protection de ton compte','Protecting your account','Protección de tu cuenta','Pwoteksyon kont ou'],
  ['Choisis la langue que tu souhaites utiliser sur ZYVORA.','Choose the language you want to use on ZYVORA.','Elige el idioma que deseas utilizar en ZYVORA.','Chwazi lang ou vle itilize sou ZYVORA a.'],
  ['Un espace pour découvrir des histoires, lire, écrire et partager ton imagination.','A space to discover stories, read, write and share your imagination.','Un espacio para descubrir historias, leer, escribir y compartir tu imaginación.','Yon espas pou dekouvri istwa, li, ekri epi pataje imajinasyon ou.']
];

const dictionaries = {
  en: Object.fromEntries(rows.map(([fr, en]) => [fr, en])),
  es: Object.fromEntries(rows.map(([fr, en, es]) => [fr, es])),
  ht: Object.fromEntries(rows.map(([fr, en, es, ht]) => [fr, ht]))
};

const normalize = value =>
  String(value || '').replace(/\s+/g, ' ').trim();

export default function LanguageRuntime({ language = 'fr' }) {
  useEffect(() => {
    const dictionary = dictionaries[language];
    if (!dictionary) return undefined;

    const reverse = new Map();

    Object.values(dictionaries).forEach(dict => {
      Object.entries(dict).forEach(([source, translated]) => {
        reverse.set(translated, source);
      });
    });

    const translate = value => {
      const clean = normalize(value);
      const source = dictionary[clean]
        ? clean
        : reverse.get(clean) || clean;

      return dictionary[source] || clean;
    };

    const translatePage = () => {
      const walker = document.createTreeWalker(
        document.body,
        NodeFilter.SHOW_TEXT
      );

      const nodes = [];
      while (walker.nextNode()) nodes.push(walker.currentNode);

      nodes.forEach(node => {
        const current = node.nodeValue;
        const clean = normalize(current);
        if (!clean) return;

        const translated = translate(clean);
        if (translated && translated !== clean) {
          node.nodeValue = current.replace(clean, translated);
        }
      });

      const elements = document.querySelectorAll(
        'input[placeholder], textarea[placeholder], input[aria-label], textarea[aria-label], button[aria-label], img[alt], [title]'
      );

      elements.forEach(element => {
        ['placeholder', 'aria-label', 'alt', 'title'].forEach(attribute => {
          const current = element.getAttribute(attribute);
          if (!current) return;

          const translated = translate(current);
          if (translated && translated !== normalize(current)) {
            element.setAttribute(attribute, translated);
          }
        });
      });
    };

    translatePage();

    const observer = new MutationObserver(() => {
      translatePage();
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true
    });

    return () => observer.disconnect();
  }, [language]);

  return null;
}
