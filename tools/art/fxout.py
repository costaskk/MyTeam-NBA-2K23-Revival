from mt import *
O=OUT+'fx/';S=OUT+'snd/';os.makedirs(O,exist_ok=True);os.makedirs(S,exist_ok=True)
A=lod('gooeymyteam.iff');B=lod('gooeymyteampackopening.iff');C=lod('gooeymyteamloading.iff')
def sv(p,n,as_,mx,q=84,crop=None):
    try:
        im=pic(p,n)
        if crop:im=im.crop(crop)
        im.thumbnail((mx,mx),Image.LANCZOS)
        if im.getchannel('A').getextrema()[0]>250:im=im.convert('RGB')
        im.save(O+as_+'.webp',quality=q)
    except Exception as e:print('X',n,repr(e)[:80])
for n in('clutchtime','triplethreat','domination','limited','unlimited','challenges'):sv(C,'t_logo_'+n,'m_'+n,700,90)
for n in'abcd':sv(A,'image_myteamnav_mural_'+n,'mural_'+n,900,80)
sv(A,'image_myteamnav_mural_e_2x1','mural_e',1400,78);sv(A,'image_myteamnav_mural_f_2x1','mural_f',1000,80);sv(A,'image_domination_players','dom_players',512,84)
for n,a,m in(('t_myteam_card_dark_matter_base_shatter','tx_shatter',256),('t_myteam_card_dark_matter_nerve','tx_nerve',700),('t_myteam_card_opal_base_color','tx_opal',700),('t_myteam_card_diamond','tx_diamond',700),('t_myteam_card_gem','tx_gem',700),('t_myteam_card_hologram','tx_holo',512),('t_myteamcard_foil','tx_foil',256),('t_myteamcard_backside','back',700),('fx_sparks','sparks',512),('fx_golden_glow','glow',256)):sv(C,n,a,m)
for n,a,m in(('fx_firework1','firework',128),('fx_light_rays_alpha','rays',512),('fx_smoke_vertical','smoke',900),('fx_flare_big','flare',400),('fx_long_flare_1','longflare',512),('fx_burst2','burst',256),('t_lightning','lightning',700),('t_light_rays','lightrays',700),('t_galaxy','galaxy',800),('t_galaxy_burst','galaxyburst',700),('t_crackle','crackle',600),('t_cracks','cracks',700),('t_rainbow','rainbow',400),('image_myteam_pack_wrap_league','wrap_league',1024),('image_myteam_pack_special_starter','wrap_2k23',1024),('image_myteam_box_wrap_default','box',512),('image_myteam_16x9_i','arena_lights',1024),('image_myteam_16x9_e','bokeh',1024),('image_myteam_ultimate_bg','gold',1024),('bg_myteam_unlimited_tournament','court_night',1024),('bg_myteam_purple_x','purple_x',900),('image_myteam_triple_threat_party_mode','green',512),('bg_myteam_domination_panel_a','dom_panel',900),('t_myteam_seasons_heroimage_default','season',900),('myteam_seasons_heroimage_default','season',900),('t_myteam_warp_4','warp',700),('t_myteam_reward_redeem_lightbeam','beam',600),('t_myteam_daily_rewards_rays','drays',700),('t_mt_coin_stack_large','coins',300),('t_token_icon','token',200),('t_myteam_reward_token_diffuse','token2',300),('icon_myteam_xp','xp',200)):sv(A,n,a,m)
for g in('amethyst','dark_matter','diamond','emerald','galaxyopal','pinkdiamond','ruby','sapphire'):sv(A,'t_myteam_reward_market_landing_'+g+'_bg','bg_'+g,900,82)
for g in('amethyst','darkmatter','diamond','emerald','galaxy_opal','gold','pink_diamond','ruby','sapphire'):sv(A,'t_myteam_menu_gem_'+g,'gem_'+g,400,88)
for g in('athletic_upgrade','defense_upgrade','left_panel','diagonal'):sv(A,'t_myteam_evolution_'+g+'_bg','evo_'+g.split('_')[0],900,80)
for k in('nba','alltime','fantasy'):sv(A,'t_myteam_domination_modeselect_'+k,'dom_'+k,700,84)
for k in range(1,39):sv(A,'myteam_crest_lvl_%d'%k,'crest%d'%k,160,86)
for i in(1,2,3):sv(B,'t_flame_fx%d'%i,'flame%d'%i,900,84)
z=get('myteam_audio.iff');n=0
for i in z.infolist():
    if i.filename.endswith('.RESA') and re.search(r'pack|reveal|box-open|card|flip|token|coin|collect|level|season|agenda|evol|ascension|unlock|claim|select|win|victory|intro|duo|whoosh|menu|reward',i.filename):
        d=z.read(i);o=d.find(b'OggS');q=d.find(b'OggS\0\x02',o+4);o=q if 0<q<o+9000 else o
        if o>0:open(S+re.sub(r'(_01)?\.RESA$','',i.filename).replace('sfx-','').replace('myteam-','')+'.ogg','wb').write(d[o:]);n+=1
print(n,'sounds');print(' '.join(sorted(os.listdir(S))))
print(len(os.listdir(O)),sum(os.path.getsize(O+f) for f in os.listdir(O))//1024,'KB pics',sum(os.path.getsize(S+f) for f in os.listdir(S))//1024,'KB snd')
