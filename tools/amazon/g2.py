from get import *
import os
J=[(model,n) for n in('jacaranda_tree','island_tree_01','island_tree_02','pachira_aquatica_01','fern_02','calathea_orbifolia_01','anthurium_botany_01','root_cluster_01','tree_stump_01','dead_tree_trunk','shrub_04','grass_medium_02','tree_small_02')]+[(tex,n) for n in('forest_leaves_02','forest_floor','brown_mud_leaves_01','bark_brown_02','red_mud_stones','red_laterite_soil_stones','forrest_ground_01','aerial_grass_rock','brown_mud_dry')]
def th(n):open('th_'+n+'.png','wb').write(g(f'https://cdn.polyhaven.com/asset_img/thumbs/{n}.png?width=256&height=256'))
J+=[(th,n) for f,n in J]
with c.ThreadPoolExecutor(10) as p:
    for f,n in [(p.submit(a,b),b) for a,b in J]:
        try:f.result()
        except Exception as e:print(n,repr(e)[:150])
from PIL import Image
import glob
T=sorted(glob.glob('th_*.png'));im=Image.new('RGB',(7*200,4*200),'white')
for i,t in enumerate(T):
    a=Image.open(t).convert('RGBA').resize((196,196));im.paste(a,(i%7*200,i//7*200),a);print(i,t)
im.save('th.png')
