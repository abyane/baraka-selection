"""Publie un reel sur la page Facebook Baraka Selection par l'API officielle de Meta (utilisateur systeme agent-publication).
python3 facebook.py <video.mp4> <texte.txt> [titre]      La cle est injectee par l'environnement ; aucune cle dans ce fichier.
GARDE-FOU : la page est figee ici ; le script s'arrete si son nom n'est pas « Baraka Selection ». Ne jamais viser Idee Smart."""
import sys,json,os,time,subprocess as S
PAGE='1431429283397469';API='https://graph.facebook.com/v23.0/'
def req(*a):
    r=S.run(['curl','-sS',*a],capture_output=True,text=True);d=json.loads(r.stdout or '{}')
    if 'error' in d: sys.exit('ERREUR META : '+json.dumps(d['error'],ensure_ascii=False)[:600])
    return d
p=req(API+PAGE+'?fields=name,access_token')
if p.get('name')!='Baraka Sélection': sys.exit('Mauvaise page : '+str(p.get('name')))
tok=['--form-string','access_token='+p['access_token']]  # jeton de page, dans le corps
video,texte=sys.argv[1],open(sys.argv[2]).read().strip()
a=['--form-string','description='+texte,'--form-string','published=true']
if len(sys.argv)>3: a+=['--form-string','title='+sys.argv[3]]
if '"' in video or ';' in video or ',' in video: sys.exit('nom de fichier refuse')
# une video verticale de moins de 90 s devient un reel ; l'envoi en trois temps (video_reels) refuse la cle de l'environnement
vid=req('-X','POST',*tok,API+PAGE+'/videos',*a,'-F','source=@'+video)['id']
for i in range(20):
    s=req('-G','--data-urlencode','access_token='+p['access_token'],API+vid+'?fields=status,permalink_url')
    if s['status'].get('publishing_phase',{}).get('status')=='complete' or s['status'].get('video_status') in('ready','error'): break
    time.sleep(5)
print(json.dumps(s,ensure_ascii=False)[:900]);print('https://www.facebook.com'+s.get('permalink_url','/reel/'+vid))
