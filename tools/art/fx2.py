import sys,re;sys.path.insert(0,'/tmp')
from mt import *
OUTD=os.path.expanduser('~/mnt/Games/MyTEAM Revival 2K23/app/look/fx/')
A=lod('gooeymyteam.iff')
L=dict(asc_up='t_ascension_card_ascend',asc_back='t_ascension_card_back',asc_grand='t_ascension_card_grand_prize',asc_img='t_myteam_reward_overlay_ascension_image',vault='t_myteam_unlimited_vault_image',coins_s='t_mt_coin_stack_small',coins_m='t_mt_coin_stack_medium',prize='icon_myteam_mystery_prize',w_box='t_myteam_reward_container_box_wrap',w_card='t_myteam_reward_container_card_wrap',w_mt='t_myteam_reward_container_mt_wrap',w_pack='t_myteam_reward_container_pack_wrap',w_token='t_myteam_reward_container_token_wrap',swirl='t_myteam_reward_overlay_swirl_fx1',door_light='t_myteam_player_reveal_door_light',redeem='t_myteam_reward_redeem_background',ring='t_myteam_prize_ring',ring0='t_myteam_prize_ring_empty',trophy='image_trophy_myteam_unlimited',atlas_asc='t_myteam_reward_overlay_texture_atlas_ascension',atlas_tok='t_myteam_reward_overlay_texture_atlas_token',atlas_mt='t_myteam_reward_overlay_texture_atlas_mt',atlas_uni='t_myteam_reward_overlay_texture_atlas_universal',rw_bg='t_myteam_daily_rewards_overlay_background',p_back='t_myteam_reward_redeem_particles_back_diamond',p_front='t_myteam_reward_redeem_particles_front_diamond',flash='t_myteam_reward_redeem_flash',tt_tile='ico_triplethreatrewards',star='star_gold2',rfloor='t_myteam_reward_overlay_floor_color',rpanel='t_myteam_reward_panel_bg',limfloor='t_myteam_limited_prize_floor_color',limbg='t_my_team_limited_prize_bg')
os.makedirs('/tmp/f2',exist_ok=True)
for a,n in L.items():
    try:
        im=pic(A,n);print(a,n,im.size);im.thumbnail((900,900),Image.LANCZOS)
        if im.getchannel('A').getextrema()[0]>250:im=im.convert('RGB')
        im.save('/tmp/f2/'+a+'.webp',quality=86)
    except Exception as e:print('X',a,repr(e)[:90])
from PIL import ImageDraw
fs=sorted(os.listdir('/tmp/f2'));S=Image.new('RGB',(7*200,((len(fs)+6)//7)*215),(60,60,80));d=ImageDraw.Draw(S)
for i,f in enumerate(fs):
    a=Image.open('/tmp/f2/'+f).convert('RGBA');a.thumbnail((194,194));S.paste(a,(i%7*200+2,i//7*215+14),a);d.text((i%7*200+2,i//7*215+1),f[:-5],fill='white')
S.save(os.path.expanduser('~/mnt/Games/MyTEAM Revival 2K23/_to_delete/f2.jpg'),quality=80)
