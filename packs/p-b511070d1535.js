/* 合併檔（發版時自動產生，原始檔在各自的 .js）：afk-dropcut.js, afk-fix1102.js, afk-soulstone.js, afk-guardup.js, afk-nosell.js, afk-blooddia.js, afk-trade.js */
;try{/*@ afk-dropcut.js */
/* ============================================================================
 * afk-dropcut.js — 掉落整理（玩家 2026-11-01 22:22，照玩家標註的「多掉的物品名稱」清單；外掛開關 dropcut，預設開）
 *
 *   清單＝外掛多加進掉落表的物品（透視鏡匯入、懷念／泡水／屍魂套裝、火焰之影素材、司祭遺物、任務與副本道具；原作者也有的不在內）。
 *   一、掉落機率 ×0.3（例：0.01% → 0.003%，取到小數 6 位四捨五入）：774 個物品。
 *       例外：「信仰的寶珠」「次元時空鑰匙碎片(上)」（打倒時才發）不動。
 *   二、刪除：517 個物品（玩家標「刪除」的）——
 *       ‧從所有掉落表拿掉；古物商人不賣、特殊裝備抽抽樂抽不到、道具包開不出來、古物學者委託不再要
 *       ‧用到它的配方（成品或材料是它）整個拿掉（古物與材料工坊等所有 NPC 製作）
 *       ‧從收藏（道具收藏、裝備收藏）拿掉，不再算進收藏件數
 *       ‧已經在背包、倉庫裡的照樣保留（還能賣）
 *   三、寵物盔甲改成製作（7 種）：不再掉落；名字拿掉「(30天)」「(7天)」；古物與材料工坊可以製作
 *       （寵物鋼鐵盔甲 ×1＋魔法結晶體 ×50＋金幣＝物品價值 ×2）。
 *   四、註記：刻印材料 7 種、印記系統材料 3 種寫進物品說明（系統尚未開放）。
 *   經典模式：這些物品本來就在經典的年代過濾之外（經典不掉），不受影響。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window, T = W.AFK_TOGGLES;
  if (T && T.register) T.register({ id: 'dropcut', name: '掉落整理（任務與製作材料保留）', group: '遊戲內容', seal: true,
    desc: '依既有名單整理額外掉落，保留任務及仍開放配方的完整材料鏈；寵物盔甲改成製作' });
  if (T && !T.enabled('dropcut')) return;
  var DATA = {"del":["ttmi_10018","ttmi_10028","ttmi_10029","ttmi_10032","ttmi_10034","ttmi_10035","ttmi_10036","ttmi_10037","ttmi_10038","ttmi_10051","ttmi_10052","ttmi_10105","ttmi_10106","ttmi_10150","ttmi_10193","ttmi_10194","ttmi_10195","ttmi_10196","ttmi_10197","ttmi_10198","ttmi_10240","ttmi_10376","ttmi_10377","ttmi_10378","ttmi_10380","ttmi_10390","ttmi_10391","ttmi_10392","ttmi_10484","ttmi_10485","ttmi_10486","ttmi_10487","ttmi_10495","ttmi_10497","ttmi_10499","ttmi_10504","ttmi_10516","ttmi_10517","ttmi_10520","ttmi_10526","ttmi_10528","ttmi_10529","ttmi_10538","ttmi_10539","ttmi_10540","ttmi_10541","ttmi_10543","ttmi_10544","ttmi_10545","ttmi_10546","ttmi_10547","ttmi_10565","ttmi_10600","ttmi_10602","ttmi_10604","ttmi_10621","ttmi_10676","ttmi_10740","ttmi_10760","ttmi_10761","ttmi_10762","ttmi_10763","ttmi_10764","ttmi_10783","ttmi_10849","ttmi_10850","ttmi_10851","ttmi_10852","ttmi_10853","ttmi_10854","ttmi_10855","ttmi_10856","ttmi_10857","ttmi_10858","ttmi_10859","ttmi_10860","ttmi_10861","ttmi_10862","ttmi_10863","ttmi_10864","ttmi_10865","ttmi_10866","ttmi_10886","ttmi_10887","ttmi_10888","ttmi_10890","ttmi_10892","ttmi_10893","ttmi_10894","ttmi_10895","ttmi_10911","ttmi_10912","ttmi_10914","ttmi_10948","ttmi_10949","ttmi_10950","ttmi_10952","ttmi_10953","ttmi_10954","ttmi_10955","ttmi_10956","ttmi_10957","ttmi_10958","ttmi_10959","ttmi_10960","ttmi_11100","ttmi_11101","ttmi_11102","ttmi_11103","ttmi_11104","ttmi_11105","ttmi_11106","ttmi_11107","ttmi_11108","ttmi_11109","ttmi_11110","ttmi_11111","ttmi_11112","ttmi_11113","ttmi_11114","ttmi_11115","ttmi_11379","ttmi_11380","ttmi_11381","ttmi_11382","ttmi_11383","ttmi_11384","ttmi_11385","ttmi_11386","ttmi_11387","ttmi_11388","ttmi_11407","ttmi_11408","ttmi_11409","ttmi_11424","ttmi_11428","ttmi_11429","ttmi_11446","ttmi_11482","ttmi_11486","ttmi_11487","ttmi_11488","ttmi_11489","ttmi_11490","ttmi_11507","ttmi_11555","ttmi_11557","ttmi_11653","ttmi_11679","ttmi_11681","ttmi_11682","ttmi_11781","ttmi_11782","ttmi_11783","ttmi_11784","ttmi_11785","ttmi_11786","ttmi_11787","ttmi_11788","ttmi_11789","ttmi_11790","ttmi_11791","ttmi_11792","ttmi_11849","ttmi_11850","ttmi_11886","ttmi_11887","ttmi_11889","ttmi_11890","ttmi_11892","ttmi_11893","ttmi_11937","ttmi_12109","ttmi_12110","ttmi_12111","ttmi_12112","ttmi_12113","ttmi_12114","ttmi_12115","ttmi_12116","ttmi_12117","ttmi_12121","ttmi_12122","ttmi_12123","ttmi_12124","ttmi_12125","ttmi_12126","ttmi_12441","ttmi_12460","ttmi_12461","ttmi_12462","ttmi_12463","ttmi_12464","ttmi_12465","ttmi_12466","ttmi_12467","ttmi_12468","ttmi_12469","ttmi_12470","ttmi_12471","ttmi_12520","ttmi_12521","ttmi_12906","ttmi_12909","ttmi_12910","ttmi_12912","ttmi_12913","ttmi_12914","ttmi_12915","ttmi_12916","ttmi_12989","ttmi_12990","ttmi_13003","ttmi_13004","ttmi_13005","ttmi_13007","ttmi_13008","ttmi_13011","ttmi_13013","ttmi_13014","ttmi_13017","ttmi_13018","ttmi_13019","ttmi_13021","ttmi_13023","ttmi_13024","ttmi_13027","ttmi_13028","ttmi_13030","ttmi_13090","ttmi_13133","ttmi_13134","ttmi_13135","ttmi_13136","ttmi_13139","ttmi_13141","ttmi_13142","ttmi_13143","ttmi_13144","ttmi_13145","ttmi_13146","ttmi_13149","ttmi_13151","ttmi_13153","ttmi_13154","ttmi_13156","ttmi_13159","ttmi_13162","ttmi_13163","ttmi_13164","ttmi_13165","ttmi_13166","ttmi_13167","ttmi_13168","ttmi_13171","ttmi_13258","ttmi_13261","ttmi_13262","ttmi_13265","ttmi_13266","ttmi_13268","ttmi_13270","ttmi_13271","ttmi_13272","ttmi_13275","ttmi_13276","ttmi_13280","ttmi_13281","ttmi_13282","ttmi_13285","ttmi_13286","ttmi_13290","ttmi_13292","ttmi_13294","ttmi_13295","ttmi_13296","ttmi_13297","ttmi_13298","ttmi_13299","ttmi_13300","ttmi_13445","ttmi_13579","ttmi_13582","ttmi_13592","ttmi_13593","ttmi_13594","ttmi_13595","ttmi_13596","ttmi_13597","ttmi_13599","ttmi_13668","ttmi_13676","ttmi_13826","ttmi_13829","ttmi_13830","ttmi_13864","ttmi_13888","ttmi_13889","ttmi_13898","ttmi_13921","ttmi_13922","ttmi_13923","ttmi_13924","ttmi_13925","ttmi_13943","ttmi_13945","ttmi_13946","ttmi_1396","ttmi_13977","ttmi_13978","ttmi_1398","ttmi_13980","ttmi_13983","ttmi_13986","ttmi_13989","ttmi_13992","ttmi_13995","ttmi_13998","ttmi_14001","ttmi_14004","ttmi_14057","ttmi_14060","ttmi_14061","ttmi_14063","ttmi_14064","ttmi_14117","ttmi_14293","ttmi_14294","ttmi_14295","ttmi_14296","ttmi_14297","ttmi_14298","ttmi_14299","ttmi_14300","ttmi_14301","ttmi_14320","ttmi_14321","ttmi_14323","ttmi_14328","ttmi_14329","ttmi_14330","ttmi_14331","ttmi_14340","ttmi_14460","ttmi_14461","ttmi_14462","ttmi_14463","ttmi_14481","ttmi_14483","ttmi_14486","ttmi_14488","ttmi_14501","ttmi_14502","ttmi_14535","ttmi_14580","ttmi_14586","ttmi_14631","ttmi_14672","ttmi_14689","ttmi_14741","ttmi_14742","ttmi_14773","ttmi_14774","ttmi_14775","ttmi_14776","ttmi_14779","ttmi_14781","ttmi_14794","ttmi_14797","ttmi_1518","ttmi_1543","ttmi_1588","ttmi_1739","ttmi_1747","ttmi_1781","ttmi_1845","ttmi_1943","ttmi_2044","ttmi_2307","ttmi_2329","ttmi_2393","ttmi_2447","ttmi_2481","ttmi_2546","ttmi_2702","ttmi_2720","ttmi_2789","ttmi_4190","ttmi_4191","ttmi_4192","ttmi_4193","ttmi_4194","ttmi_4198","ttmi_4202","ttmi_4206","ttmi_4207","ttmi_4208","ttmi_4209","ttmi_4210","ttmi_4214","ttmi_4215","ttmi_4218","ttmi_4219","ttmi_4382","ttmi_4396","ttmi_4440","ttmi_4441","ttmi_4442","ttmi_4443","ttmi_4444","ttmi_4445","ttmi_4446","ttmi_4447","ttmi_4507","ttmi_4512","ttmi_473","ttmi_495","ttmi_497","ttmi_5114","ttmi_5117","ttmi_5186","ttmi_5187","ttmi_5188","ttmi_5189","ttmi_5194","ttmi_5195","ttmi_5196","ttmi_5197","ttmi_5202","ttmi_5203","ttmi_5204","ttmi_5205","ttmi_5317","ttmi_5318","ttmi_5319","ttmi_5411","ttmi_5450","ttmi_7042","ttmi_7043","ttmi_710","ttmi_7121","ttmi_7122","ttmi_7123","ttmi_7135","ttmi_7155","ttmi_7156","ttmi_7157","ttmi_7158","ttmi_7159","ttmi_7160","ttmi_7161","ttmi_7163","ttmi_7204","ttmi_7205","ttmi_7206","ttmi_7207","ttmi_7208","ttmi_7209","ttmi_7210","ttmi_7211","ttmi_7212","ttmi_7213","ttmi_7214","ttmi_7215","ttmi_8110","ttmi_8111","ttmi_9057","ttmi_9058","ttmi_9059","ttmi_9102","ttmi_9118","ttmi_9120","ttmi_9122","ttmi_9123","ttmi_9197","ttmi_9324","ttmi_9371","ttmi_9372","ttmi_9373","ttmi_9374","ttmi_9375","ttmi_9376","ttmi_9377","ttmi_9378","ttmi_9379","ttmi_9411","ttmi_9414","ttmi_9424","ttmi_9459","ttmi_9460","ttmi_9461","ttmi_9462","ttmi_9463","ttmi_9466","ttmi_9467","ttmi_9468","ttmi_9469","ttmi_9470","ttmi_9473","ttmi_9474","ttmi_9475","ttmi_9476","ttmi_9568","ttmi_9587","ttmi_9588","ttmi_9631","ttmi_9715","ttmi_9784","ttmi_9786","ttmi_9787","ttmi_9824","ttmi_9891","ttmi_9903","ttmi_9907","ttmi_9908","ttmi_9925","ttmi_9926"],"red":["afk_aq_mask","afk_cs_d1","afk_cs_d3","afk_cs_d4","afk_cs_e1","afk_cs_e2","afk_cs_e3","afk_cs_g1","afk_cs_g3","afk_cs_i1","afk_cs_i3","afk_cs_k2","afk_cs_k3","afk_cs_m1","afk_cs_w3","afk_cs_w4","afk_mat_yh_head","afk_mat_yh_nail","afk_mat_yh_rib","afk_mat_yh_spine","afk_mat_yh_tail","afk_mat_yh_wing","afk_q_hd_echo","afk_q_hd_note","afk_q_hd_ord_earth","afk_q_hd_ord_fire","afk_q_hd_ord_water","afk_q_hd_ord_wind","afk_q_hd_resid","afk_q_hd_seal","afk_q_hp_m_ant","afk_q_hp_m_faf","afk_q_hp_m_lin","afk_q_hp_m_val","afk_q_lion_crest","afk_q_lion_letter","afk_q_lion_list","afk_q_lion_petal","afk_set_old_bone_armor","afk_set_old_bone_helm","afk_set_old_bone_shield","afk_set_old_gnome_cloak","afk_set_old_gnome_helm","afk_set_old_gnome_shield","afk_set_old_oasis_armor","afk_set_old_oasis_cloak","afk_set_old_oasis_helm","afk_set_old_oasis_shield","afk_set_sh_armor","afk_set_sh_boots","afk_set_sh_cloak","afk_set_sh_gloves","afk_set_sh_helm","afk_set_wet_armor","afk_set_wet_boots","afk_set_wet_cloak","afk_set_wet_gloves","afk_set_wet_hat","afk_set_wet_headgear","afk_set_wet_hood","potion_heal_ttmi_125","potion_heal_ttmi_127","potion_heal_ttmi_129","potion_heal_ttmi_149","potion_heal_ttmi_4422","potion_heal_ttmi_9400","potion_heal_ttmi_9935","relic_priest_collar","relic_priest_gloves","relic_priest_hood","relic_priest_robe","relic_priest_sandals","ttmi_1001","ttmi_10045","ttmi_10046","ttmi_1005","ttmi_10063","ttmi_1009","ttmi_10103","ttmi_10104","ttmi_10110","ttmi_10111","ttmi_1019","ttmi_10277","ttmi_10279","ttmi_10281","ttmi_10285","ttmi_10297","ttmi_10298","ttmi_10333","ttmi_10389","ttmi_1041","ttmi_1043","ttmi_10462","ttmi_10463","ttmi_1047","ttmi_1049","ttmi_10490","ttmi_10491","ttmi_10503","ttmi_1051","ttmi_10514","ttmi_10531","ttmi_10532","ttmi_10550","ttmi_10551","ttmi_10568","ttmi_10569","ttmi_10570","ttmi_10580","ttmi_1063","ttmi_10638","ttmi_10640","ttmi_10641","ttmi_10642","ttmi_10643","ttmi_10644","ttmi_10656","ttmi_1067","ttmi_10678","ttmi_10709","ttmi_10712","ttmi_10720","ttmi_10767","ttmi_10769","ttmi_10771","ttmi_10772","ttmi_10773","ttmi_10775","ttmi_10778","ttmi_10779","ttmi_10780","ttmi_10889","ttmi_10891","ttmi_10903","ttmi_10907","ttmi_10946","ttmi_10947","ttmi_10980","ttmi_10981","ttmi_11090","ttmi_11417","ttmi_11425","ttmi_11441","ttmi_11442","ttmi_11443","ttmi_11444","ttmi_11445","ttmi_11447","ttmi_11448","ttmi_11477","ttmi_11479","ttmi_11480","ttmi_11498","ttmi_11502","ttmi_11503","ttmi_11506","ttmi_11518","ttmi_11577","ttmi_11578","ttmi_11606","ttmi_11608","ttmi_11637","ttmi_11638","ttmi_11639","ttmi_11640","ttmi_11641","ttmi_11642","ttmi_11643","ttmi_11696","ttmi_11697","ttmi_11698","ttmi_11699","ttmi_11721","ttmi_11722","ttmi_11794","ttmi_11795","ttmi_11822","ttmi_11825","ttmi_11829","ttmi_11830","ttmi_11851","ttmi_11852","ttmi_11863","ttmi_11866","ttmi_11878","ttmi_11882","ttmi_11883","ttmi_11884","ttmi_11898","ttmi_11936","ttmi_11938","ttmi_11980","ttmi_12027","ttmi_12060","ttmi_12061","ttmi_12064","ttmi_12065","ttmi_12473","ttmi_12474","ttmi_12476","ttmi_12477","ttmi_12478","ttmi_12479","ttmi_12480","ttmi_12481","ttmi_12482","ttmi_12483","ttmi_12485","ttmi_12486","ttmi_12487","ttmi_12513","ttmi_12894","ttmi_12895","ttmi_12922","ttmi_12925","ttmi_12927","ttmi_12941","ttmi_13002","ttmi_13012","ttmi_13022","ttmi_13051","ttmi_13057","ttmi_13076","ttmi_13081","ttmi_13085","ttmi_13129","ttmi_13130","ttmi_13131","ttmi_13186","ttmi_13188","ttmi_13189","ttmi_13191","ttmi_13192","ttmi_13194","ttmi_13195","ttmi_13323","ttmi_13324","ttmi_13340","ttmi_13341","ttmi_13342","ttmi_13343","ttmi_13403","ttmi_13416","ttmi_13417","ttmi_13418","ttmi_13419","ttmi_13422","ttmi_13423","ttmi_13428","ttmi_13430","ttmi_13431","ttmi_13432","ttmi_13591","ttmi_13631","ttmi_13636","ttmi_13652","ttmi_13660","ttmi_13679","ttmi_1368","ttmi_13710","ttmi_13712","ttmi_13713","ttmi_13714","ttmi_13715","ttmi_13716","ttmi_13717","ttmi_13718","ttmi_13719","ttmi_13720","ttmi_13721","ttmi_13722","ttmi_13723","ttmi_13724","ttmi_13725","ttmi_13726","ttmi_13728","ttmi_13729","ttmi_1373","ttmi_1375","ttmi_13859","ttmi_13893","ttmi_13894","ttmi_13895","ttmi_13900","ttmi_13901","ttmi_13902","ttmi_13903","ttmi_13928","ttmi_13948","ttmi_13949","ttmi_13950","ttmi_13951","ttmi_13957","ttmi_14051","ttmi_14054","ttmi_14081","ttmi_14082","ttmi_14083","ttmi_14084","ttmi_14118","ttmi_14119","ttmi_14120","ttmi_14121","ttmi_1414","ttmi_14190","ttmi_14223","ttmi_14268","ttmi_14314","ttmi_14315","ttmi_14316","ttmi_14322","ttmi_14336","ttmi_14337","ttmi_14434","ttmi_14444","ttmi_14445","ttmi_14452","ttmi_14468","ttmi_14471","ttmi_14472","ttmi_14482","ttmi_14485","ttmi_14516","ttmi_14527","ttmi_14528","ttmi_14530","ttmi_14548","ttmi_14549","ttmi_14550","ttmi_14552","ttmi_14553","ttmi_14560","ttmi_14564","ttmi_14565","ttmi_14566","ttmi_14567","ttmi_14568","ttmi_14570","ttmi_14572","ttmi_14576","ttmi_14584","ttmi_14610","ttmi_14611","ttmi_14612","ttmi_14613","ttmi_14614","ttmi_14617","ttmi_14627","ttmi_14628","ttmi_14629","ttmi_14630","ttmi_14648","ttmi_14664","ttmi_14665","ttmi_14666","ttmi_14693","ttmi_14716","ttmi_14722","ttmi_14724","ttmi_14730","ttmi_14772","ttmi_14802","ttmi_14807","ttmi_14808","ttmi_14810","ttmi_14812","ttmi_14813","ttmi_14814","ttmi_14815","ttmi_14816","ttmi_14817","ttmi_14818","ttmi_14819","ttmi_14820","ttmi_14821","ttmi_14822","ttmi_14825","ttmi_14826","ttmi_14827","ttmi_14828","ttmi_14829","ttmi_14830","ttmi_14831","ttmi_14832","ttmi_14833","ttmi_14834","ttmi_14835","ttmi_14836","ttmi_14837","ttmi_14838","ttmi_14839","ttmi_14840","ttmi_14842","ttmi_14843","ttmi_14844","ttmi_14845","ttmi_14846","ttmi_14847","ttmi_14848","ttmi_14849","ttmi_14850","ttmi_14852","ttmi_14853","ttmi_14854","ttmi_14855","ttmi_14856","ttmi_14857","ttmi_14858","ttmi_14859","ttmi_14860","ttmi_14862","ttmi_14863","ttmi_14864","ttmi_14865","ttmi_14868","ttmi_14869","ttmi_14870","ttmi_14871","ttmi_14873","ttmi_14874","ttmi_14876","ttmi_14877","ttmi_14878","ttmi_14879","ttmi_14880","ttmi_14881","ttmi_14882","ttmi_14883","ttmi_14884","ttmi_14885","ttmi_14886","ttmi_14887","ttmi_14914","ttmi_14916","ttmi_1526","ttmi_1562","ttmi_1573","ttmi_1581","ttmi_1623","ttmi_1626","ttmi_1636","ttmi_1640","ttmi_1643","ttmi_1647","ttmi_1649","ttmi_1676","ttmi_1689","ttmi_175","ttmi_1763","ttmi_1769","ttmi_1814","ttmi_185","ttmi_1884","ttmi_190","ttmi_196","ttmi_2014","ttmi_206","ttmi_2127","ttmi_2129","ttmi_2158","ttmi_2168","ttmi_2188","ttmi_2190","ttmi_2199","ttmi_2201","ttmi_2203","ttmi_2215","ttmi_2273","ttmi_2292","ttmi_2331","ttmi_2340","ttmi_2423","ttmi_2425","ttmi_2443","ttmi_2445","ttmi_2486","ttmi_2518","ttmi_2520","ttmi_2522","ttmi_2548","ttmi_2550","ttmi_2554","ttmi_2557","ttmi_2650","ttmi_2654","ttmi_2737","ttmi_2791","ttmi_4064","ttmi_410","ttmi_412","ttmi_414","ttmi_416","ttmi_418","ttmi_420","ttmi_422","ttmi_4222","ttmi_4223","ttmi_4268","ttmi_4279","ttmi_4320","ttmi_4323","ttmi_4336","ttmi_4345","ttmi_4380","ttmi_4381","ttmi_4397","ttmi_4434","ttmi_4508","ttmi_4511","ttmi_452","ttmi_5030","ttmi_5031","ttmi_5084","ttmi_5086","ttmi_5087","ttmi_5088","ttmi_5090","ttmi_5097","ttmi_5109","ttmi_5112","ttmi_5113","ttmi_5115","ttmi_5116","ttmi_5118","ttmi_5119","ttmi_5178","ttmi_5179","ttmi_5180","ttmi_5181","ttmi_5247","ttmi_5250","ttmi_5251","ttmi_5252","ttmi_5253","ttmi_5254","ttmi_5320","ttmi_5335","ttmi_5410","ttmi_5413","ttmi_5422","ttmi_5423","ttmi_5424","ttmi_5425","ttmi_5426","ttmi_5427","ttmi_5428","ttmi_5449","ttmi_588","ttmi_596","ttmi_6001","ttmi_608","ttmi_61","ttmi_612","ttmi_622","ttmi_624","ttmi_626","ttmi_628","ttmi_63","ttmi_630","ttmi_65","ttmi_674","ttmi_7006","ttmi_7016","ttmi_7018","ttmi_7019","ttmi_7020","ttmi_7044","ttmi_7093","ttmi_7102","ttmi_7112","ttmi_7113","ttmi_7114","ttmi_7115","ttmi_7137","ttmi_7149","ttmi_719","ttmi_725","ttmi_731","ttmi_733","ttmi_735","ttmi_737","ttmi_761","ttmi_773","ttmi_775","ttmi_779","ttmi_781","ttmi_783","ttmi_797","ttmi_8001","ttmi_8002","ttmi_8003","ttmi_8004","ttmi_8006","ttmi_8007","ttmi_8008","ttmi_8009","ttmi_8010","ttmi_8011","ttmi_8012","ttmi_8013","ttmi_8014","ttmi_8015","ttmi_8016","ttmi_8017","ttmi_8018","ttmi_8019","ttmi_8020","ttmi_8021","ttmi_8022","ttmi_8025","ttmi_8026","ttmi_8027","ttmi_8028","ttmi_8029","ttmi_8030","ttmi_8031","ttmi_8032","ttmi_8033","ttmi_8034","ttmi_8035","ttmi_8036","ttmi_8039","ttmi_8041","ttmi_8042","ttmi_8044","ttmi_8047","ttmi_8050","ttmi_8051","ttmi_8054","ttmi_8055","ttmi_8057","ttmi_8058","ttmi_8059","ttmi_8060","ttmi_8061","ttmi_8062","ttmi_8063","ttmi_8066","ttmi_8067","ttmi_8068","ttmi_8069","ttmi_8070","ttmi_8071","ttmi_8072","ttmi_8073","ttmi_8074","ttmi_8078","ttmi_8079","ttmi_8088","ttmi_8089","ttmi_8090","ttmi_8112","ttmi_8127","ttmi_8129","ttmi_8133","ttmi_8137","ttmi_8138","ttmi_827","ttmi_829","ttmi_831","ttmi_833","ttmi_9044","ttmi_9053","ttmi_9077","ttmi_9081","ttmi_9083","ttmi_9090","ttmi_9092","ttmi_9093","ttmi_9094","ttmi_9095","ttmi_9096","ttmi_9097","ttmi_9098","ttmi_9116","ttmi_9179","ttmi_9187","ttmi_9196","ttmi_9215","ttmi_9218","ttmi_9219","ttmi_9220","ttmi_9221","ttmi_9223","ttmi_927","ttmi_9304","ttmi_9417","ttmi_9418","ttmi_9490","ttmi_9491","ttmi_9492","ttmi_9493","ttmi_9494","ttmi_9499","ttmi_9500","ttmi_9510","ttmi_9511","ttmi_9521","ttmi_9522","ttmi_9523","ttmi_9524","ttmi_9526","ttmi_9564","ttmi_9565","ttmi_9566","ttmi_9567","ttmi_9585","ttmi_9586","ttmi_9611","ttmi_9612","ttmi_9628","ttmi_9635","ttmi_9637","ttmi_9641","ttmi_9642","ttmi_9644","ttmi_9657","ttmi_9658","ttmi_9659","ttmi_9675","ttmi_9677","ttmi_9678","ttmi_9679","ttmi_9680","ttmi_9705","ttmi_9711","ttmi_9761","ttmi_9779","ttmi_9780","ttmi_9781","ttmi_9782","ttmi_9783","ttmi_9820","ttmi_9821","ttmi_9822","ttmi_9823","ttmi_9825","ttmi_9827","ttmi_9855","ttmi_9856","ttmi_9857","ttmi_9858","ttmi_9859","ttmi_9860","ttmi_9861","ttmi_9862","ttmi_9863","ttmi_9865","ttmi_9866","ttmi_9867","ttmi_9868","ttmi_9869","ttmi_9870","ttmi_9871","ttmi_9872","ttmi_9873","ttmi_9881","ttmi_9882","ttmi_9883","ttmi_9884","ttmi_9885","ttmi_9887","ttmi_9888","ttmi_9902","ttmi_9909","ttmi_9932","ttmi_9943","ttmi_9945","ttmi_9947","ttmi_9950","ttmi_9953","ttmi_9954","ttmi_9955"],"notes":{"ttmi_2443":"mark","ttmi_14482":"mark","ttmi_11448":"engrave","ttmi_11606":"engrave","ttmi_61":"engrave","ttmi_11447":"engrave","ttmi_2518":"mark","ttmi_797":"engrave","ttmi_775":"engrave","ttmi_13636":"engrave"},"hidden":["ttmi_5413"],"craft":{"寵物光明盔甲":["ttmi_2491"],"寵物幻魔甲 (30天)":["ttmi_13585"],"寵物幻魔甲 (7天)":["ttmi_13584"],"寵物戰甲 (30天)":["ttmi_13587"],"寵物戰甲 (7天)":["ttmi_13586"],"寵物祝福盔甲":["ttmi_2497"],"寵物靈甲 (7天)":["ttmi_13588"]}};
  var K = 0.3;
  var toSet = function (a) { var o = Object.create(null); (a || []).forEach(function (x) { o[x] = 1; }); return o; };
  var DEL = toSet(DATA.del), RED = toSet(DATA.red), PET = Object.create(null);
  // 玩家 2026-11-02 01:02 再刪：失去氣息的傲慢之塔傳送符（封印的 1～10 樓）、失去氣息的職業技能（魔法書、技術書、戰士的印記、精靈水晶、黑暗精靈水晶）、
  //   失去氣息的死亡騎士的烈炎之劍（連同用它做死亡騎士的烈炎之劍的配方）
  var EXTRA = /^失去氣息的 ?(封印的傲慢之塔\d+樓傳送符|魔法書|技術書|戰士的印記|精靈水晶|黑暗精靈水晶|死亡騎士的烈炎之劍)/;
  var extra = []; Object.keys(DB.items).forEach(function (id) { var d = DB.items[id]; if (d && EXTRA.test(String(d.n || '')) && !DEL[id]) { DEL[id] = 1; extra.push(id); } });
  // Ping 11-20 11:45：烈焰手套(31天) 漏掉了（同系列寒慄／震裂／暴風手套(31天) 早已刪除）→ 一起刪
  // 精準之牙(7天)／(30天)：沒有任務、配方用到，同樣刪除（Ping 11-20 11:47）
  ['ttmi_11680', 'ttmi_13578', 'ttmi_13581'].forEach(function (id) { if (DB.items[id] && !DEL[id]) { DEL[id] = 1; extra.push(id); } });
  // Ping 11-20 13:29：收藏冊整理——變身卷軸類、不符合遊戲觀的活動／節慶／商城道具、真龍內甲、四種鱗、修練者解咒卷軸等一起刪除（187 種）
  var COL_DEL_1120 = ["ttmi_13716", "ttmi_13723", "ttmi_14567", "ttmi_14565", "ttmi_13718", "ttmi_13725", "ttmi_14566", "ttmi_11822", "ttmi_13712", "ttmi_13719", "ttmi_13726", "ttmi_13715", "ttmi_14572", "ttmi_13722", "ttmi_13729", "ttmi_13710", "ttmi_14568", "ttmi_13717", "ttmi_13724", "ttmi_10580", "ttmi_14316", "ttmi_13720", "ttmi_13714", "ttmi_14570", "ttmi_13721", "ttmi_13728", "ttmi_11577", "ttmi_11578", "ttmi_14617", "ttmi_9860", "ttmi_12474", "ttmi_12473", "ttmi_12477", "ttmi_12476", "ttmi_12480", "ttmi_12479", "ttmi_12483", "ttmi_12482", "ttmi_14629", "ttmi_14630", "ttmi_12061", "ttmi_12060", "ttmi_13323", "ttmi_5178", "ttmi_5180", "ttmi_9471", "ttmi_10257", "ttmi_10258", "ttmi_10261", "ttmi_10259", "ttmi_10260", "ttmi_14268", "ttmi_13085", "ttmi_13324", "ttmi_9048", "ttmi_9047", "ttmi_9966", "ttmi_10974", "ttmi_9904", "ttmi_9445", "ttmi_9575", "ttmi_11740", "ttmi_9577", "ttmi_10699", "ttmi_9578", "ttmi_9573", "ttmi_9105", "ttmi_10786", "ttmi_10796", "ttmi_11535", "ttmi_11532", "ttmi_10793", "ttmi_10790", "ttmi_10797", "ttmi_10791", "ttmi_11536", "ttmi_10798", "ttmi_10794", "ttmi_11533", "ttmi_10788", "ttmi_10789", "ttmi_10795", "ttmi_11534", "ttmi_10792", "ttmi_10799", "ttmi_10787", "ttmi_14491", "ttmi_14494", "ttmi_14490", "ttmi_610", "ttmi_606", "ttmi_13356", "ttmi_13355", "ttmi_9104", "ttmi_10430", "ttmi_10431", "ttmi_10429", "ttmi_10428", "ttmi_9579", "ttmi_10800", "ttmi_10810", "ttmi_10807", "ttmi_10804", "ttmi_10805", "ttmi_10808", "ttmi_10802", "ttmi_10803", "ttmi_10809", "ttmi_10813", "ttmi_10806", "ttmi_10801", "ttmi_9446", "ttmi_9905", "ttmi_9576", "ttmi_13447", "ttmi_13448", "ttmi_13449", "ttmi_13450", "ttmi_9574", "ttmi_10121", "ttmi_10122", "ttmi_10120", "ttmi_10119", "ttmi_13590", "ttmi_11468", "ttmi_11474", "ttmi_11462", "ttmi_11465", "ttmi_11471", "ttmi_11469", "ttmi_11466", "ttmi_11472", "ttmi_11470", "ttmi_11476", "ttmi_11464", "ttmi_11467", "ttmi_11473", "ttmi_10433", "ttmi_10434", "ttmi_14657", "ttmi_14654", "ttmi_14652", "ttmi_14656", "ttmi_14653", "ttmi_14655", "afk_matgift_ttmi_9956", "afk_matgift_ttmi_9957", "ttmi_5134", "ttmi_11637", "ttmi_10251", "ttmi_10255", "ttmi_9872", "ttmi_9871", "ttmi_9873", "ttmi_9932", "ttmi_5135", "ttmi_5051", "ttmi_5133", "ttmi_9137", "ttmi_9138", "ttmi_9136", "ttmi_10971", "ttmi_9703", "ttmi_9477", "ttmi_10246", "ttmi_10973", "ttmi_9989", "ttmi_10266", "ttmi_9990", "ttmi_9121", "ttmi_9988", "ttmi_9022", "ttmi_10263", "ttmi_10247", "ttmi_9987", "ttmi_10972", "ttmi_9923", "ttmi_9795", "ttmi_9478", "ttmi_10265", "ttmi_10249", "ttmi_10254", "ttmi_10264", "ttmi_10248", "ttmi_mix_food_hpmp", "ttmi_mix_food_atk", "ttmi_mix_food_def", "ttmi_9921", "ttmi_9922", "ttmi_9924"];
  // 11-21：營養料理是洛依在賣的增益料理（自動吃料理也靠它）——只從收藏冊拿掉，不刪道具、不下架
  COL_DEL_1120.forEach(function (id) { var d = DB.items[id]; if (!d) return; if (/^ttmi_mix_food_/.test(id)) { d.lmDropOptional = true; return; } if (!DEL[id]) { DEL[id] = 1; extra.push(id); } });
  // Ping 11-21 10:46：怪物掉落的「傷害減免」「傷害減免機率」（名稱是能力敘述、不是道具）→ 整個移除（不掉落、不販售、不進收藏冊）
  ['ttmi_12487', 'ttmi_12488'].forEach(function (id) { if (DB.items[id] && !DEL[id]) { DEL[id] = 1; extra.push(id); } });
  // Ping 11-17 01:26：純白的沙：MR 也全部移除（STUN／HOLD 已經移除；舊存檔已有的保留）
  Object.keys(DB.items).forEach(function (id) { var d = DB.items[id]; if (d && /^純白的沙：/.test(String(d.n || '')) && !DEL[id]) { DEL[id] = 1; extra.push(id); } });
  // 任務先建立、清理後執行：古物委託會快取材料排序。不可移除材料後仍留下無法交付的任務，
  // 也不可重排章節來替換舊進度。以實際任務依賴保護原 ID 與原掉落，涵蓋後續載入版本的新增需求。
  var QUEST_KEEP = Object.create(null);
  var keepQuest = function (id, reason) { if (typeof id !== 'string' || !DB.items[id]) return; var a = QUEST_KEEP[id] || (QUEST_KEEP[id] = []); if (a.indexOf(reason) < 0) a.push(reason); };
  if (typeof TRIAL_Q !== 'undefined') Object.keys(TRIAL_Q).forEach(function (key) {
    var q = TRIAL_Q[key]; (q.reqs || []).forEach(function (r) { keepQuest(r[0], '任務需求：' + key); });
    (q.rewards || []).forEach(function (id) { keepQuest(id, '固定任務獎勵：' + key); });
  });
  Object.keys(DB.items).forEach(function (id) { if (DB.items[id].questItem) keepQuest(id, '任務道具'); });
  if (W.AFK_JUNKQ && W.AFK_JUNKQ.tiers) W.AFK_JUNKQ.tiers().slice(1).forEach(function (list, i) {
    list.forEach(function (id) { keepQuest(id, '古物劇情／常駐委託：' + (i + 1)); });
  });
  var restoredQuests = Object.keys(DEL).filter(function (id) { return !!QUEST_KEEP[id]; });
  restoredQuests.forEach(function (id) { delete DEL[id]; });
  extra = extra.filter(function (id) { return !QUEST_KEEP[id]; });
  // 保留仍開放的製作鏈：材料被清理時，舊 purge 會連整張配方一起刪掉。
  // 從保留的成品往前追材料，直到固定點；不復活無人使用的退役成品或封閉循環。
  // 魔法結晶體與多魯加傳家寶另有融合版政策，不能以舊配方作為恢復理由。
  var CRAFT_KEEP = Object.create(null), craftRows = [], restoredCraft = [];
  var dragonHeirs = toSet([410, 412, 414, 416, 418, 420, 422].map(function (n) { return 'ttmi_' + n; }));
  if (typeof CRAFT_RECIPES !== 'undefined') Object.keys(CRAFT_RECIPES).forEach(function (npc) {
    (CRAFT_RECIPES[npc] || []).forEach(function (r) { craftRows.push(r); });
  });
  var addCustom = function (list, mats, src) { (list || []).forEach(function (r) {
    craftRows.push({ result: r.result, req: (r.mats || mats || []).concat([{ id: r.src || src }]) });
  }); };
  if (typeof DEMONKING_RECIPES !== 'undefined') addCustom(DEMONKING_RECIPES, DEMONKING_MATS);
  if (typeof LUMIEL_RECIPES !== 'undefined') addCustom(LUMIEL_RECIPES);
  if (typeof MYSTICWAND_RECIPES !== 'undefined') addCustom(MYSTICWAND_RECIPES, MYSTICWAND_MATS);
  if (typeof SLAYER_RECIPES !== 'undefined') addCustom(SLAYER_RECIPES, null, SLAYER_SRC_ID);
  var changed = true;
  while (changed) {
    changed = false;
    craftRows.forEach(function (r) {
      var d = DB.items[r.result];
      if (!d || DEL[r.result] || d.ttmiPolyRemoved || d.ttmiRetired || d.ttmiEvent || d.gmOnly || r.result === 'ttmi_7102' || dragonHeirs[r.result]) return;
      (r.req || []).forEach(function (q) {
        var id = q && q.id, m = DB.items[id]; if (!m || id === 'gold' || m.ttmiPolyRemoved || m.gmOnly) return;
        var uses = CRAFT_KEEP[id] || (CRAFT_KEEP[id] = []); if (uses.indexOf(r.result) < 0) uses.push(r.result);
        if (DEL[id]) { delete DEL[id]; restoredCraft.push(id); changed = true; }
      });
    });
  }
  extra = extra.filter(function (id) { return !CRAFT_KEEP[id]; });
  Object.keys(DATA.craft).forEach(function (n) { DATA.craft[n].forEach(function (id) { PET[id] = 1; }); });
  var TABLES = ['MOB_DROPS', 'DARK_WEAPON_DROPS', 'DARK_CRYSTAL_DROPS', 'DRAGON_DROPS', 'WARRIOR_DROPS', 'MEM_DROPS'];
  var tbl = function (n) { try { return (0, eval)('typeof ' + n + ' !== "undefined" ? ' + n + ' : null'); } catch (e) { return null; } };
  var round = function (v) { return Math.round(v * K * 1e6) / 1e6; };
  var done = new WeakSet(), stats = { reduced: 0, removed: 0, recipes: 0, misc: 0, equip: 0 };
  var idOf = function (e) { return Array.isArray(e) ? e[0] : (e && typeof e === 'object' ? (e.id || null) : e); };

  // ── 一＋二＋三：掉落表 ──
  // 11-20（Ping 13:37）：這次補進收藏冊掉落的道具（名稱怪物、紅騎士團、x靈、恢復原作掉落的）最低 1%
  var MIN1 = toSet(["ttmi_9081", "ttmi_12941", "ttmi_12922", "ttmi_1814", "ttmi_9675", "ttmi_1626", "ttmi_9705", "ttmi_9943", "ttmi_13188", "ttmi_9522", "ttmi_10638", "ttmi_10277", "ttmi_1884", "ttmi_4279", "ttmi_9083", "ttmi_13186", "ttmi_10767", "ttmi_9521", "ttmi_5410", "ttmi_11498", "ttmi_11898", "ttmi_14553", "ttmi_13859", "ttmi_1676", "ttmi_9526", "ttmi_14560", "ttmi_10279", "ttmi_10771", "ttmi_9678", "ttmi_10641", "ttmi_11721", "ttmi_14550", "ttmi_10490", "ttmi_14081", "ttmi_9679", "ttmi_11825", "ttmi_13191", "ttmi_12927", "ttmi_14083", "ttmi_13432", "ttmi_1414", "ttmi_13189", "ttmi_9524", "ttmi_14082", "ttmi_13428", "ttmi_14548", "ttmi_10946", "ttmi_10769", "ttmi_10281", "ttmi_1769", "ttmi_9677", "ttmi_12925", "ttmi_10640", "ttmi_14084", "ttmi_13430", "ttmi_11722", "ttmi_14549", "ttmi_10947", "ttmi_14802", "ttmi_14716", "ttmi_9680", "ttmi_13192", "ttmi_13431", "ttmi_12895", "ttmi_12894", "ttmi_10045", "ttmi_10046", "ttmi_2331", "ttmi_2188", "ttmi_11882", "ttmi_11980", "ttmi_10772", "ttmi_9947", "ttmi_2190", "ttmi_13076", "ttmi_14612", "ttmi_9090", "ttmi_13195", "ttmi_13194", "ttmi_13422", "ttmi_10775", "ttmi_9950", "ttmi_10285", "ttmi_13416", "ttmi_14614", "ttmi_9092", "ttmi_13948", "ttmi_13949", "ttmi_12027", "ttmi_2203", "ttmi_10720", "ttmi_10642", "ttmi_7044", "ttmi_13419", "ttmi_11506", "ttmi_9095", "ttmi_12513", "ttmi_10643", "ttmi_10773", "ttmi_13417", "ttmi_10333", "ttmi_14576", "ttmi_14584", "ttmi_14613", "ttmi_2292", "ttmi_10903", "ttmi_10644", "ttmi_10981", "ttmi_13423", "ttmi_13418", "ttmi_14434", "ttmi_13403", "ttmi_2650", "ttmi_12487", "ttmi_11503", "ttmi_10780", "ttmi_9955", "ttmi_13130", "ttmi_2445", "ttmi_11851", "ttmi_11641", "ttmi_11608", "ttmi_2486", "ttmi_11642", "ttmi_11643", "ttmi_14444", "ttmi_14445", "ttmi_11502", "ttmi_13129", "ttmi_5030", "ttmi_10779", "ttmi_2548", "ttmi_2550", "ttmi_11938", "ttmi_11936", "ttmi_9953", "ttmi_13341", "ttmi_13342", "ttmi_13340", "ttmi_13343", "ttmi_14664", "ttmi_14665", "ttmi_14666", "ttmi_11852", "ttmi_11640", "ttmi_13679", "ttmi_13900", "ttmi_10389", "ttmi_10110", "ttmi_13131", "ttmi_10463", "ttmi_1573", "ttmi_608", "ttmi_452", "ttmi_8059", "ttmi_674", "ttmi_9820", "ttmi_9586", "ttmi_9585", "ttmi_14873", "ttmi_612"]);
  var tables = function () {
    TABLES.forEach(function (n) {
      var t = tbl(n); if (!t) return;
      Object.keys(t).forEach(function (m) {
        var L = t[m]; if (!Array.isArray(L)) return;
        for (var i = L.length - 1; i >= 0; i--) {
          var e = L[i], id = idOf(e);
          if (DEL[id] || PET[id]) { L.splice(i, 1); stats.removed++; continue; }
          if (RED[id] && Array.isArray(e) && typeof e[1] === 'number' && !done.has(e)) { e[1] = round(e[1]); done.add(e); stats.reduced++; }
          if (MIN1[id] && Array.isArray(e) && typeof e[1] === 'number' && e[1] < 1) { e[1] = 1; done.add(e); }   // 11-20 Ping：收藏冊道具最低 1%
        }
      });
    });
  };
  // ── 二：配方、商店、收藏 ──
  var purged = false;
  var purge = function () {
    try { var A = W.AFK_TTMI_ITEMS; if (A && A.purge && !purged) { var r = A.purge(DEL); stats.recipes += r.recipes || 0; if (A.unDrop) A.unDrop(PET); } } catch (e) {}
    try {
      if (typeof CRAFT_RECIPES !== 'undefined') Object.keys(CRAFT_RECIPES).forEach(function (npc) {
        var L = CRAFT_RECIPES[npc]; if (!Array.isArray(L)) return;
        for (var i = L.length - 1; i >= 0; i--) { var r = L[i]; if (r && (DEL[r.result] || (r.req || []).some(function (q) { return q && DEL[q.id]; }))) { L.splice(i, 1); stats.recipes++; } }
      });
    } catch (e) {}
    try {
      if (typeof SHOP_LISTS !== 'undefined') Object.keys(SHOP_LISTS).forEach(function (k) {
        var L = SHOP_LISTS[k]; if (!Array.isArray(L)) return;
        for (var i = L.length - 1; i >= 0; i--) { var e = L[i], id = typeof e === 'string' ? e : (e && (e.id || e[0])); if (DEL[id]) L.splice(i, 1); }
      });
    } catch (e) {}
    try {
      if (typeof MISC_CAT_ITEMS !== 'undefined') Object.keys(MISC_CAT_ITEMS).forEach(function (k) { var L = MISC_CAT_ITEMS[k]; for (var i = L.length - 1; i >= 0; i--) if (DEL[L[i]]) { delete MISC_ITEM_CAT[L[i]]; L.splice(i, 1); stats.misc++; } });
      if (typeof OBTAINABLE_MISC !== 'undefined') Object.keys(DEL).forEach(function (id) { delete OBTAINABLE_MISC[id]; });
    } catch (e) {}
    try {
      if (typeof EQUIP_CAT_ITEMS !== 'undefined') Object.keys(EQUIP_CAT_ITEMS).forEach(function (k) { var L = EQUIP_CAT_ITEMS[k]; if (!Array.isArray(L)) return; for (var i = L.length - 1; i >= 0; i--) if (DEL[L[i]]) { delete EQUIP_ITEM_CAT[L[i]]; L.splice(i, 1); stats.equip++; } });
    } catch (e) {}
    Object.keys(DEL).forEach(function (id) { var d = DB.items[id]; if (d) { d.afkDeleted = true; d.ttmiEvent = true; d.ttmiRetired = true; d.ttmiCurated = false; d.gachaWeight = 0; } });
    purged = true;
  };
  // ── 三：寵物盔甲改成製作 ──
  var PET_BASE = 'pet_arm_steel', CRYSTAL = 'ttmi_7102';
  var pets = function () {
    Object.keys(DB.items).forEach(function (id) { var d = DB.items[id]; if (d && d.slot === 'petarm' && /\s*\((\d+)天\)\s*$/.test(d.n || '')) d.n = String(d.n).replace(/\s*\((\d+)天\)\s*$/, ''); });
    var A = W.AFK_TTMI_ITEMS, R = A && A.recipes; if (!R || !DB.items[PET_BASE] || !DB.items[CRYSTAL]) return;
    var made = Object.create(null);
    Object.keys(DATA.craft).forEach(function (n) {
      var ids = DATA.craft[n], id = ids[0], d = DB.items[id]; if (!d) return;
      if (made[d.n] || R.some(function (r) { return r && r.result === id && r.afkPetCraft; })) { made[d.n] = 1; return; }
      made[d.n] = 1;
      R.push({ result: id, req: [{ id: PET_BASE, cnt: 1 }, { id: CRYSTAL, cnt: 50 }, { id: 'gold', cnt: Math.max(10000, Math.round((Number(d.p) || 50000) * 2)) }], yield: 1, afkPetCraft: true });
      d.d = String(d.d || '').replace(/\n?【製作】[^\n]*/, '') + '\n【製作】古物與材料工坊：寵物鋼鐵盔甲 ×1＋魔法結晶體 ×50＋金幣。';
    });
  };
  // ── 四：註記 ──
  var NOTE = { engrave: '【刻印】使用刻印所需的材料（刻印系統尚未開放）。', mark: '【印記】開啟印記系統的必備材料（印記系統尚未開放）。' };
  var notes = function () {
    Object.keys(DATA.notes).forEach(function (id) { var d = DB.items[id], t = NOTE[DATA.notes[id]]; if (!d || !t || String(d.d || '').indexOf(t) >= 0) return; d.d = String(d.d || '') + '\n' + t; });
    (DATA.hidden || []).forEach(function (id) { if (DB.items[id]) DB.items[id].afkRebirthHidden = true; });   // 轉生用隱藏道具（效果在 afk-hidden，說明不寫）
  };
  // ── 五（Ping 11-20 13:29）：名稱裡有怪物、紅騎士團（克特）、x靈系列（元素怪）的收藏冊道具，補進那些怪的掉落 ──
  //   機率最低 1%（Ping 13:37）。原作有掉落怪的其他道具，改成不再擋（merged/drop-policy-data 拿掉那幾筆），一樣最低 1%。經典模式不加。
  var ADD_1120 = [["克特", "ttmi_1814", 0.3], ["克特", "ttmi_13188", 0.3], ["克特", "ttmi_13186", 0.3], ["強盜", "ttmi_13859", 0.003], ["強盜頭目", "ttmi_13859", 0.003], ["克特", "ttmi_13191", 0.3], ["克特", "ttmi_13189", 0.3], ["惡魔", "ttmi_1769", 0.3], ["克特", "ttmi_13192", 0.3], ["曼波兔", "ttmi_10045", 0.003], ["曼波兔", "ttmi_10046", 0.003], ["安塔瑞斯", "ttmi_14612", 0.3], ["克特", "ttmi_13195", 0.3], ["克特", "ttmi_13194", 0.3], ["林德拜爾", "ttmi_14614", 0.3], ["克特", "ttmi_2203", 0.3], ["法利昂", "ttmi_14613", 0.3], ["水靈之主", "ttmi_11851", 0.003], ["深淵水靈", "ttmi_11851", 0.003], ["水精靈王", "ttmi_11851", 0.003], ["骷髏", "ttmi_2486", 0.003], ["骷髏弓箭手", "ttmi_2486", 0.003], ["骷髏斧手", "ttmi_2486", 0.003], ["骷髏槍兵", "ttmi_2486", 0.003], ["骷髏神射手", "ttmi_2486", 0.003], ["骷髏警衛", "ttmi_2486", 0.003], ["骷髏鬥士", "ttmi_2486", 0.003], ["深淵火靈", "ttmi_14444", 0.003], ["火精靈王", "ttmi_14444", 0.003], ["深淵風靈", "ttmi_14445", 0.003], ["風精靈王", "ttmi_14445", 0.003], ["妖魔", "ttmi_11938", 0.003], ["妖魔弓箭手", "ttmi_11938", 0.003], ["妖魔鬥士", "ttmi_11938", 0.003], ["妖魔法師", "ttmi_11938", 0.003], ["妖魔巡守", "ttmi_11938", 0.003], ["火靈之主", "ttmi_11852", 0.003], ["深淵火靈", "ttmi_11852", 0.003], ["火精靈王", "ttmi_11852", 0.003], ["惡魔", "ttmi_13900", 0.3]];
  var addDrops = function () {
    try {
      if (typeof MOB_DROPS === 'undefined' || (typeof player !== 'undefined' && player && player.classicMode)) return;
      ADD_1120.forEach(function (a) { if (!DB.items[a[1]] || DEL[a[1]]) return; var L = MOB_DROPS[a[0]] || (MOB_DROPS[a[0]] = []); if (!L.some(function (e) { return e && e[0] === a[1]; })) { var ne = [a[1], Math.max(1, a[2])]; done.add(ne); L.push(ne); } });
      tables();
      if (typeof W.__afkDexCacheBump === 'function') W.__afkDexCacheBump();
    } catch (e) {}
  };
  // 收藏冊：別的外掛晚一點才把道具放進收藏冊 → 載入後再清一次刪除名單
  // 11-20 Ping：收藏冊裡標「不計入完成條件」的道具直接從收藏冊拿掉
  var OPT = function (id) { var d = DB.items[id]; return !!(d && d.lmDropOptional); };
  var colPurge = function () {
    try {
      if (typeof EQUIP_CAT_ITEMS !== 'undefined') Object.keys(EQUIP_CAT_ITEMS).forEach(function (k) { var L = EQUIP_CAT_ITEMS[k]; if (!Array.isArray(L)) return; for (var i = L.length - 1; i >= 0; i--) if (DEL[L[i]] || OPT(L[i])) { try { delete EQUIP_ITEM_CAT[L[i]]; } catch (e) {} L.splice(i, 1); } });
      if (typeof MISC_CAT_ITEMS !== 'undefined') Object.keys(MISC_CAT_ITEMS).forEach(function (k) { var L = MISC_CAT_ITEMS[k]; if (!Array.isArray(L)) return; for (var i = L.length - 1; i >= 0; i--) if (DEL[L[i]] || OPT(L[i])) { try { delete MISC_ITEM_CAT[L[i]]; } catch (e) {} L.splice(i, 1); } });
    } catch (e) {}
  };
  // 已登錄過的道具會被核心「動態補登」放回收藏冊 → 補登後再拿掉（只拿掉清單，登錄紀錄不動）
  var drop1 = function (id) {
    if (!(DEL[id] || OPT(id))) return;
    [[typeof EQUIP_CAT_ITEMS !== 'undefined' && EQUIP_CAT_ITEMS, typeof EQUIP_ITEM_CAT !== 'undefined' && EQUIP_ITEM_CAT], [typeof MISC_CAT_ITEMS !== 'undefined' && MISC_CAT_ITEMS, typeof MISC_ITEM_CAT !== 'undefined' && MISC_ITEM_CAT]].forEach(function (x) {
      var L = x[0], M = x[1]; if (!L || !M || !M[id]) return; var a = L[M[id]]; if (Array.isArray(a)) { var i = a.indexOf(id); if (i >= 0) a.splice(i, 1); } delete M[id];
    });
  };
  var wrapReg = function () {
    ['registerEquipObtained', 'registerMiscObtained'].forEach(function (fn) {
      var o = W[fn]; if (typeof o !== 'function' || o.__afkColCut) return;
      W[fn] = function (id) { var r = o.apply(this, arguments); try { drop1(id); } catch (e) {} return r; }; W[fn].__afkColCut = true;
      try { (0, eval)(fn + ' = window.' + fn); } catch (e) {}
    });
    ['ensureEquipBook', 'ensureMiscDex', 'mergeSharedIntoPlayer'].forEach(function (fn) {
      var o = W[fn]; if (typeof o !== 'function' || o.__afkColCut) return;
      W[fn] = function () { var r = o.apply(this, arguments); try { colPurge(); } catch (e) {} return r; }; W[fn].__afkColCut = true;
      try { (0, eval)(fn + ' = window.' + fn); } catch (e) {}
    });
  };
  var run = function () { try { tables(); purge(); pets(); notes(); addDrops(); colPurge(); } catch (e) { console.warn('[AFK-dropcut]', e); } };
  run();
  W.addEventListener('load', function () { try { tables(); } catch (e) {} setTimeout(function () { addDrops(); colPurge(); wrapReg(); }, 600); setTimeout(function () { wrapReg(); colPurge(); }, 3000); });
  W.__afkDropCut = { EXTRA: extra, DEL: DEL, RED: RED, PET: PET, K: K, stats: stats, run: run, data: DATA, questProtected: QUEST_KEEP, restoredQuestItems: restoredQuests, craftProtected: CRAFT_KEEP, restoredCraftItems: restoredCraft };
})();

}catch(e){try{console.error("[pack] afk-dropcut.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-fix1102.js */
/* ============================================================================
 * afk-fix1102.js — 玩家 2026-11-02 01:02 的系統調整（外掛開關 fix1102，預設開；經典模式不套用）
 *
 *   一、滿等不給經驗：傭兵（和你自己）已經到等級上限（未轉生 100、一轉 150、二轉 200）時不再累積經驗，
 *       解散時也不會再出現「累積的 N 經驗已直接結算至來源角色」。
 *   二、隊伍人數的掉寶倍率：上限從 ×8 改成 ×16（你＋還站著的傭兵，每人 ×1）；金幣一樣。
 *       席琳夢域鏡本身的掉寶倍率 ×8 → ×7（核心補丁 82）。
 *   三、多魯嘉傳家之寶：一律給龍之鑽石——1 世 50、2 世 1,000、3 世 1,500、4 世 2,000、5 世 2,500、6 世 3,000、7 世 50,000。
 *   四、濃縮古代藥水（afk-ancient 定義物品）：工匠薩克原本的三條濃縮體力恢復劑配方改成做濃縮古代藥水
 *       （古代體力恢復劑／強力／終極 ×3＋金幣 5 萬 → 1 罐）。
 *   五、收藏冊：已經拿不到的道具（掉落、商店、製作、抽獎、道具包都沒有，而且是透視鏡匯入後下架或刪除的）從道具收藏、裝備收藏拿掉。
 *   六、村莊 NPC 站位：NPC 越加越多擠成一團，畫完村莊後把太近的 NPC 互相推開（只動擠在一起的，盡量留在原本的位置附近）。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window, T = W.AFK_TOGGLES;
  if (T && T.register) T.register({ id: 'fix1102', name: '11/02 調整（滿等不給經驗、掉寶人數 ×16、多魯嘉給龍鑽、濃縮古代藥水、收藏冊、NPC 站位）', group: '遊戲玩法', seal: true,
    desc: '滿等不再累積經驗；隊伍人數掉寶倍率上限 ×16；夢域鏡掉寶 ×7；多魯嘉傳家之寶改給龍之鑽石；濃縮配方改做濃縮古代藥水；拿不到的道具移出收藏冊；村莊 NPC 不再擠在一起' });
  var on = function () { return !T || T.enabled('fix1102'); };
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var classic = function () { var p = P(); return !!(p && p.classicMode); };
  var hidden = function () { return !T || T.enabled('hiddenbonus'); };
  var dreamOn = function () { var p = P(); return !!(p && p.sherineDream && p.sherineMad); };
  var esc = function (x) { return String(x == null ? '' : x).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var wrapG = function (name, mk) { if (typeof W[name] !== 'function') return false; var o = W[name]; W[name] = mk(o); try { (0, eval)(name + ' = window.' + name); } catch (e) {} return true; };

  // ── 一、滿等不給經驗 ──
  var capOf = function (x) { try { return typeof W.__afkLvCap === 'function' ? W.__afkLvCap(x) : 100; } catch (e) { return 100; } };
  wrapG('__afkExpCarry', function (o) { return function (x, raw) { if (on() && x && !x.classicMode && (x.lv || 1) >= capOf(x)) return 0; return o.apply(this, arguments); }; });

  // ── 二、隊伍人數掉寶 ──
  var PARTY_CAP = 16, DREAM_BASE = 7;
  W.__afkDreamDropBase = function () { return on() ? DREAM_BASE : 8; };
  wrapG('partyRewardMult', function (o) {
    return function () {
      var r = o.apply(this, arguments), p = P();
      if (!on() || !p || p.classicMode) return r;
      if (dreamOn() && hidden()) return 1;   // 隱藏規則十二：夢域鏡裡隊伍人數不加掉寶
      return Math.min(PARTY_CAP, 1 + (p.allies || []).filter(function (a) { return a && !a._downed; }).length);
    };
  });

  // ── 三、多魯嘉傳家之寶 ──
  var DOLU = { ttmi_410: 50, ttmi_412: 1000, ttmi_414: 1500, ttmi_416: 2000, ttmi_418: 2500, ttmi_420: 3000, ttmi_422: 50000 };
  var addDia = function (n) { try { var r = W.pandoraAdjustSharedDiamonds(n) || {}; return !!r.ok; } catch (e) { return false; } };
  var doluText = function () {
    Object.keys(DOLU).forEach(function (id) { var d = DB.items[id]; if (!d) return; if (d._afkDoluOrig == null) d._afkDoluOrig = d.d; d.d = on() ? '打開後得到龍之鑽石 ' + DOLU[id].toLocaleString() + ' 顆。' : d._afkDoluOrig; });
  };
  wrapG('useItem', function (o) {
    return function (u, silent) {
      try {
        var p = P(), it = p && (p.inv || []).find(function (x) { return x && x.uid === u; });
        if (it && DOLU[it.id] && on() && !p.classicMode) {
          if (it.lock || !(it.cnt > 0)) return false;
          var n = DOLU[it.id];
          if (!addDia(n)) { if (typeof logSys === 'function') logSys('<span class="text-red-400">龍之鑽石帳戶暫時無法寫入，傳家之寶沒有打開。</span>'); return false; }
          it.cnt = (it.cnt || 1) - 1; if (it.cnt <= 0) p.inv.splice(p.inv.indexOf(it), 1);
          if (typeof logSys === 'function') logSys('<span class="text-cyan-300">你打開了' + esc(DB.items[it.id].n) + '，得到龍之鑽石 ' + n.toLocaleString() + ' 顆。</span>');
          try { if (typeof renderTabs === 'function') renderTabs(); if (typeof updateUI === 'function') updateUI(); if (typeof saveGame === 'function') saveGame(); } catch (e) {}
          return true;
        }
      } catch (e) { console.warn('[AFK-fix1102] dolu', e); }
      return o.apply(this, arguments);
    };
  });

  // ── 四、濃縮古代藥水配方 ──
  var condensed = function () {
    var A = W.__afkAncient; if (!A || !A.CPOTS || !on()) return 0;
    var map = { potion_heal_ttmi_137: 0, potion_heal_ttmi_139: 1, potion_heal_ttmi_141: 2 }, n = 0;
    var L = (typeof CRAFT_RECIPES !== 'undefined' && CRAFT_RECIPES.npc_ttmi_workshop) || [];
    L.forEach(function (r) {
      if (!r || !(r.result in map) || r.afkCondensed) return;
      var i = map[r.result], id = A.CPOTS[i], base = A.CBASE[i]; if (!DB.items[id] || !DB.items[base]) return;
      var gold = (r.req || []).filter(function (q) { return q && q.id === 'gold'; })[0];
      r.result = id; r.req = [{ id: base, cnt: 3 }, { id: 'gold', cnt: gold ? gold.cnt : 50000 }]; r.yield = 1; r.afkCondensed = true; n++;
    });
    if (n && typeof buildRecipeIndex === 'function') try { buildRecipeIndex(); } catch (e) {}
    return n;
  };

  // ── 五、收藏冊：拿不到的道具 ──
  var pruned = { misc: [], equip: [] };
  var obtainable = function () {
    var S = Object.create(null), add = function (id) { if (id && DB.items[id]) S[id] = 1; };
    Object.keys(DB.items).forEach(function (id) { if ((DB.items[id].gachaWeight || 0) > 0) S[id] = 1; });
    ['MOB_DROPS', 'DARK_WEAPON_DROPS', 'DARK_CRYSTAL_DROPS', 'DRAGON_DROPS', 'WARRIOR_DROPS', 'MEM_DROPS'].forEach(function (n) {
      var t; try { t = (0, eval)('typeof ' + n + ' !== "undefined" ? ' + n + ' : null'); } catch (e) {}
      if (t) Object.keys(t).forEach(function (m) { (t[m] || []).forEach(function (e) { add(Array.isArray(e) ? e[0] : (e && e.id) || e); }); });
    });
    try { if (typeof SHOP_LISTS === 'object') Object.keys(SHOP_LISTS).forEach(function (k) { (SHOP_LISTS[k] || []).forEach(function (x) { add(typeof x === 'string' ? x : x && x.id); }); }); } catch (e) {}
    try { Object.keys(CRAFT_RECIPES).forEach(function (k) { (CRAFT_RECIPES[k] || []).forEach(function (r) { if (r) add(r.result); }); }); } catch (e) {}
    var A = W.AFK_TTMI_ITEMS;
    try { A.shopStock().forEach(function (x) { add(typeof x === 'string' ? x : x.id); }); A.gachaPool().forEach(add); } catch (e) {}
    try { (A.recipes || []).forEach(function (r) { if (r) add(r.result); }); } catch (e) {}   // 古物與材料工坊關著時 CRAFT_RECIPES 是空的，照樣算
    try { (A.source.items || []).forEach(function (r) { (r.contents || []).forEach(function (c) { add(A.resolve(c.sourceId)); }); }); } catch (e) {}
    try { Object.keys(TRIAL_Q).forEach(function (k) { (TRIAL_Q[k].rewards || []).forEach(add); }); } catch (e) {}
    try { Object.keys(DB.towns).forEach(function (t) { (DB.towns[t].npcs || []).forEach(function (n) { try { (getShopItemsForNpc(n.id) || []).forEach(add); } catch (e) {} }); }); } catch (e) {}
    return S;
  };
  // 只拿掉「透視鏡匯入後下架／刪除」的（核心與其他外掛的道具有很多是程式裡發的，查不到來源也不能當成拿不到）
  var dead = function (id) { var d = DB.items[id]; return !!(d && (d.afkDeleted || d.ttmiRetired || d.ttmiPolyRemoved || (d.ttmiEvent && !d.ttmiCurated))); };
  var petDup = function (id) { var C = W.__afkDropCut; return !!(C && C.PET && C.PET[id]); };
  var prune = function () {
    if (!on()) return;
    var S = obtainable();
    var cut = function (CAT, ITEM, out, extra) {
      if (typeof CAT !== 'object' || !CAT) return;
      Object.keys(CAT).forEach(function (k) {
        var L = CAT[k]; if (!Array.isArray(L)) return;
        for (var i = L.length - 1; i >= 0; i--) { var id = L[i]; if (!S[id] && (dead(id) || (extra && extra(id)))) { L.splice(i, 1); if (ITEM) delete ITEM[id]; out.push(id); } }
      });
    };
    try { cut(MISC_CAT_ITEMS, typeof MISC_ITEM_CAT !== 'undefined' ? MISC_ITEM_CAT : null, pruned.misc); } catch (e) {}
    try { cut(EQUIP_CAT_ITEMS, typeof EQUIP_ITEM_CAT !== 'undefined' ? EQUIP_ITEM_CAT : null, pruned.equip, petDup); } catch (e) {}
    try { if (typeof OBTAINABLE_MISC !== 'undefined') pruned.misc.forEach(function (id) { delete OBTAINABLE_MISC[id]; }); } catch (e) {}
  };

  // ── 六、村莊 NPC 站位 ──
  var RX = 9.5, RY = 11, XMIN = 5, XMAX = 95, YMIN = 26, YMAX = 92;
  var relax = function () {
    var map = document.getElementById('town-npc-map'); if (!map || !on()) return 0;
    var els = [].slice.call(map.querySelectorAll('.town-npc'));
    if (els.length < 2) return 0;
    var pts = els.map(function (el) { var x = parseFloat(el.style.left), y = parseFloat(el.style.top); return { el: el, x: x, y: y, x0: x, y0: y }; }).filter(function (q) { return isFinite(q.x) && isFinite(q.y); });
    var moved = 0;
    for (var it = 0; it < 80; it++) {
      var any = false;
      for (var i = 0; i < pts.length; i++) for (var j = i + 1; j < pts.length; j++) {
        var a = pts[i], b = pts[j], dx = (b.x - a.x) / RX, dy = (b.y - a.y) / RY, d = Math.hypot(dx, dy);
        if (d >= 1) continue;
        any = true;
        if (d < 1e-6) { dx = (j % 2 ? 1 : -1) * 0.6; dy = 0.4; d = Math.hypot(dx, dy); }
        var push = (1 - d) / 2 * 1.02, ux = dx / d, uy = dy / d;
        a.x -= ux * push * RX; a.y -= uy * push * RY; b.x += ux * push * RX; b.y += uy * push * RY;
      }
      pts.forEach(function (q) { q.x = Math.max(XMIN, Math.min(XMAX, q.x)); q.y = Math.max(YMIN, Math.min(YMAX, q.y)); });
      if (!any) break;
    }
    pts.forEach(function (q) {
      if (Math.abs(q.x - q.x0) < 0.05 && Math.abs(q.y - q.y0) < 0.05) return;
      moved++; q.el.style.left = (Math.round(q.x * 100) / 100) + '%'; q.el.style.top = (Math.round(q.y * 100) / 100) + '%'; q.el.style.zIndex = Math.round(q.y * 10);
    });
    if (moved && typeof W._scheduleTownLabelResolve === 'function') try { W._scheduleTownLabelResolve(); } catch (e) {}
    return moved;
  };
  wrapG('renderTownNPCMap', function (o) { return function () { var r = o.apply(this, arguments); try { relax(); } catch (e) { console.warn('[AFK-fix1102] npc', e); } return r; }; });

  // 02:56 再調：人多的村莊（說話之島、奇岩、亞丁）把外掛加的 NPC 移到人少的村莊
  //   冒險者公會 接待員：說話之島、奇岩、亞丁、歐瑞 → 古魯丁村莊、歐瑞村莊、海賊島村莊；遠征隊長 托爾：→ 古魯丁村莊
  var MOVES = { npc_afk_guild: ['town_gludin', 'town_oren', 'town_pirate_village'], npc_afk_exped: ['town_gludin'] };
  var moved = false;
  var moveNpcs = function () {
    if (moved || !on()) return; moved = true;
    Object.keys(MOVES).forEach(function (id) {
      var def = null;
      Object.keys(DB.towns).forEach(function (t) { var L = DB.towns[t].npcs || []; for (var i = L.length - 1; i >= 0; i--) if (L[i] && L[i].id === id) { def = def || L[i]; L.splice(i, 1); } });
      if (!def) return;
      MOVES[id].forEach(function (t) { var tw = DB.towns[t]; if (tw && !(tw.npcs || []).some(function (n) { return n.id === id; })) (tw.npcs = tw.npcs || []).push(def); });
    });
  };
  var boot = function () { doluText(); condensed(); prune(); moveNpcs(); };
  boot(); W.addEventListener('load', boot);

  // ── 地區專屬掉落（玩家 2026-11-02 12:15）：借用傲慢之塔怪物的地圖（慾望洞穴的小惡魔、象牙塔的死亡之劍、黑騎士前哨的魔狼）
  //   不再掉傲慢之塔的移動卷軸與封印傳送符；只有傲慢之塔各樓層與時空裂痕會掉 ──
  var LOCK = [{ item: /^item_pride_(scroll|sealed)_\d+$/, ok: function (map) { return /^pride_/.test(map || '') || !!(typeof state !== 'undefined' && state.riftRun); } }];
  var dropFilter = function (mob, list) {
    var map = typeof mapState !== 'undefined' && mapState ? mapState.current : '';
    var out = list.filter(function (e) { var id = Array.isArray(e) ? e[0] : e; return !LOCK.some(function (L) { return L.item.test(id) && !L.ok(map); }); });
    return out.length === list.length ? list : out;
  };
  var prevDF = W.__afkDropListFilter;
  W.__afkDropListFilter = function (mob, list) { if (typeof prevDF === 'function') list = prevDF(mob, list) || list; return T && !T.enabled('fix1102') ? list : dropFilter(mob, list); };
  W.__afkFix1102 = { MOVES: MOVES, LOCK: LOCK, dropFilter: dropFilter, PARTY_CAP: PARTY_CAP, DREAM_BASE: DREAM_BASE, DOLU: DOLU, condensed: condensed, prune: prune, pruned: function () { return pruned; }, obtainable: obtainable, relax: relax, RX: RX, RY: RY };
})();

}catch(e){try{console.error("[pack] afk-fix1102.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-soulstone.js */
/* ============================================================================
 * afk-soulstone.js — 靈魂石系統（玩家 2026-11-01 18:23；外掛開關 soulstone，預設開）
 *
 *   參照《天堂：戰與和》的靈魂石：用某隻頭目的靈魂石，就能在訓練所裡單獨叫出那一隻頭目來打。
 *   一、NPC：席琳神殿的「扎爾」（外型借惡魔，縮小到 65%）。看自己的靈魂石、召喚、製作都在這裡；靈魂石也可以直接從背包使用。
 *   二、靈魂石：每一隻頭目各一種。範圍（11-02 01:02 再改：只剩原作名單＋謀叛者的低語＋六隻指定的副本頭目，見 ALLOW；19:16 版）：遊戲原本就有的頭目＋支配者傲慢之塔、謀叛者的低語、哈汀的時空；
 *       四龍（含四龍副本、侵蝕的安塔瑞斯巢穴）、世界事件、地區霸主、其他外掛新增的頭目沒有。先前發出去的停用靈魂石讀檔時換成隨機的。
 *       使用＝進入「靈魂石訓練所」，自己一個人（傭兵留在外面，打完或離開時回到隊伍）挑戰那一隻頭目。
 *       頭目的能力、掉落物跟原本一樣（照頭目名字的掉落表）；訓練所裡不再掉靈魂石。打倒後 3 秒回到原本的地方。
 *       倒下、或自己換地圖＝這次挑戰結束（靈魂石已經用掉）。讀檔時還在訓練所裡的話，回到席琳神殿、傭兵歸隊。
 *   三、取得：
 *       ‧Lv60 以上的一般怪物（野外、地監、傲慢之塔；攻城、時空裂痕、暗夢星迴不算）：每隻 0.02% 掉一顆隨機靈魂石、2% 掉 1 個靈魂石碎片
 *       ‧頭目（訓練所以外）：每隻 5% 掉一顆隨機靈魂石
 *       ‧扎爾製作：靈魂石碎片 ×150 → 隨機靈魂石 ×1；失去光芒的傳說裝備 ×10（哪一種都可以）→ 隨機靈魂石 ×1
 *         （19:16：每件傳說裝備都有「失去光芒的」版本，怪物掉落表有那件傳說裝備就另外照它的機率 ×5、最多 20% 掉）
 *       隨機靈魂石＝所有頭目平均抽一種。
 *   經典模式：扎爾不出現、不掉落、不能使用。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window, T = W.AFK_TOGGLES;
  if (T && T.register) T.register({ id: 'soulstone', name: '靈魂石系統（扎爾）', group: '遊戲內容', seal: true,
    desc: '席琳神殿的扎爾：每隻頭目各有一種靈魂石，使用後在訓練所單獨挑戰那隻頭目（掉落物相同）；Lv60 以上怪物、頭目會掉靈魂石與碎片，碎片 150 個或失去光芒的傳說裝備 10 件可做一顆隨機靈魂石' });
  var on = function () { return !T || T.enabled('soulstone'); };
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var S = function () { return (typeof state !== 'undefined' && state) ? state : {}; };
  var tk = function () { return Number(S().ticks) || 0; };
  var esc = function (x) { return String(x == null ? '' : x).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var sys = function (h) { try { if (typeof logSys === 'function') logSys(h); } catch (e) {} };
  var ok = function () { var p = P(); return !!(p && on() && !p.classicMode); };

  var PREFIX = 'afk_soul_', SHARD = 'mat_soulstone_shard', ROOM = 'afk_soul_room', ROOM_N = '靈魂石訓練所', HOME = 'town_sherine';
  var NPC_ID = 'npc_afk_zal', NPC_N = '扎爾';
  var RATE = { stone: 0.0002, shard: 0.02, boss: 0.05, minLv: 60 }, COST = { shard: 150, legend: 10 }, BACK_MS = 3000;
  var ICON = 'assets/icons/items/靈魂之球.png';

  // ── 一、靈魂石 ──
  //   範圍（玩家 2026-11-01 19:16）：遊戲原本就有的頭目（野外王、軍王、傲慢之塔、冰之女王、底比斯、提卡爾、日出之國…）
  //   ＋支配者傲慢之塔、傲慢之塔的反王肯恩／賽尼斯、謀叛者的低語、哈汀的時空。
  //   不要：四龍（含四龍副本與侵蝕的安塔瑞斯巢穴）、世界事件、地區霸主、透視鏡匯入的其他頭目、其他外掛新增的頭目；攻城物件、樓梯、傳送門。
  var EXCL = { pride_stairs: 1, obli_portal: 1 };
  var DRAGON = /^(antaras|fafurion|valakas|lindvior)$|^cr_(fafurion|valakas|lindvior)_|^ant_/;
  var PLUGIN_OK = /^afk_boss_(kenrauhel|cerenis)$|^afk_traitor_|^afk_hd_/;
  var bossLike = function (id) {
    var m = DB.mobs[id];
    return !!(m && m.boss && (m.lv || 0) > 1 && m.n && !m.siegeEnemy && !m.noAttack && !m.pledgeEnemy && m.race !== '血盟' && !/^siege_/.test(id) && !EXCL[id]);
  };
  // 玩家 2026-11-02 01:02：只剩這些（天堂原作的靈魂石名單＋謀叛者的低語＋指定的副本頭目）
  //   黑騎士隊長、死亡騎士、哈汀之影、黑魔法師、惡魔、墮落、長老（琪娜、艾迪爾、巴塔斯、巴洛斯、泰瑪斯、安迪斯、拉曼斯、巴陸德）、
  //   四軍王（海露拜、蕾雅、巴蘭卡、史雷佛）、謀叛者的低語（反王肯恩、魔女賽尼斯、冥皇丹特斯）、
  //   大魔法師歐林、黑翼賽尼斯、失控的巴風特、大魔法師哈汀、火焰之影（真身）、闇龍哈爾巴斯。原作名單裡的「魔法師」本作沒有這隻頭目。
  var ALLOW = ['afk_ttmi_43', 'dk', 'iv_hatin', 'iv_blackmage', 'nm_034', 'fallen_boss',
    'de_elder_kina', 'de_elder_adiel', 'de_elder_batas', 'de_elder_balos', 'de_elder_taimas', 'de_elder_andis', 'de_elder_ramas', 'de_elder_balud',
    'de_king_heruby', 'de_king_laia', 'de_king_baranka', 'de_king_slayer',
    'afk_traitor_ken', 'afk_traitor_senis', 'afk_traitor_dantes',
    'afk_hd_orin', 'afk_hd_senis', 'afk_hd_baph', 'afk_hd_hardin', 'afk_hp_flame', 'afk_hp_halpas'];
  // 11-17（Ping：新王的靈魂石要怎麼取得）：王者系列（地圖王、副本王 afk_mb_*）也有自己的靈魂石——打倒牠時 5% 掉牠自己的那顆；隨機靈魂石的抽籤池不變
  var MB = /^afk_mb_/;
  var eligible = function (id) { return (ALLOW.indexOf(id) >= 0 || MB.test(id)) && !!DB.mobs[id]; };
  var BOSSES = [];
  var mkStone = function (id, legacy) {
    var m = DB.mobs[id], sid = PREFIX + id; if (DB.items[sid]) return;
    DB.items[sid] = { n: '靈魂石：' + m.n, type: 'etc', eff: 'afk_soulstone', soulBoss: id, req: 'all', p: 500, gachaWeight: 0, noJunk: true,
      c: 'text-fuchsia-300', img: ICON, soulLegacy: !!legacy,
      d: legacy ? '這顆靈魂石已經停用。讀檔時扎爾會把它換成一顆隨機的靈魂石。'
        : '封著「' + m.n + '」（Lv' + m.lv + '）魂魄的石頭。使用後進入靈魂石訓練所，自己一個人（傭兵留在外面）挑戰這隻頭目；頭目的能力與掉落物跟原本相同。' };
    try { if (typeof ITEM_WEIGHTS !== 'undefined' && ITEM_WEIGHTS[DB.items[sid].n] == null) ITEM_WEIGHTS[DB.items[sid].n] = 5; } catch (e) {}
  };
  var indexedMapBosses;
  var build = function () {
    indexedMapBosses = W.__afkMapBoss;
    Object.keys(DB.mobs).forEach(function (id) {
      if (!bossLike(id) && !eligible(id)) return;
      if (eligible(id)) { if (DB.items[PREFIX + id] && DB.items[PREFIX + id].soulLegacy) delete DB.items[PREFIX + id]; mkStone(id, false); if (BOSSES.indexOf(id) < 0) BOSSES.push(id); }
      else mkStone(id, true);   // 11-01 18:23 版本發出去的靈魂石（已停用的頭目）：保留道具資料，讀檔時換掉
    });
    BOSSES.sort(function (a, b) { return ((DB.mobs[a].lv || 0) - (DB.mobs[b].lv || 0)) || String(DB.mobs[a].n).localeCompare(String(DB.mobs[b].n), 'zh-Hant'); });
  };
  build();
  W.addEventListener('load', build);
  try { if (DB.items[SHARD]) DB.items[SHARD].d = '製作材料。席琳神殿的扎爾收 150 個，換一顆隨機的靈魂石。'; } catch (e) {}
  var isStone = function (id) { var d = id && DB.items[id]; return !!(d && d.eff === 'afk_soulstone' && d.soulBoss && !d.soulLegacy); };
  var isLegacy = function (id) { var d = id && DB.items[id]; return !!(d && d.eff === 'afk_soulstone' && d.soulLegacy); };
  // 11-25 Ping 選 B：隨機靈魂石（怪物掉落、碎片、失去光芒的傳說裝備）改成全部頭目一起平均抽，王者系列也抽得到
  function currentPool() {
    // 地圖王模組載入得比較晚。玩家能操作時，背景圖片可能仍在下載。
    if (W.__afkMapBoss && W.__afkMapBoss !== indexedMapBosses) build();
    return BOSSES;
  }
  var randomStone = function () { var pool = currentPool(); return PREFIX + pool[Math.floor(Math.random() * pool.length)]; };

  // ── 背包小工具 ──
  var countOf = function (id) { var p = P(); return p ? (p.inv || []).reduce(function (s, i) { return s + (i && i.id === id ? Math.max(1, Number(i.cnt) || 1) : 0); }, 0) : 0; };
  var take = function (id, n) {
    var p = P(); if (!p || countOf(id) < n) return false;
    for (var i = p.inv.length - 1; i >= 0 && n > 0; i--) {
      var it = p.inv[i]; if (!it || it.id !== id) continue;
      var c = Math.max(1, Number(it.cnt) || 1), u = Math.min(c, n);
      if (c > u) it.cnt = c - u; else p.inv.splice(i, 1);
      n -= u;
    }
    return true;
  };
  var give = function (id, n) { try { gainItem(id, n || 1, true, true); } catch (e) {} };
  var stoneLine = function (id, how) { var d = DB.items[id]; return '<span class="font-bold" style="color:#e879f9">' + esc(d ? d.n : id) + '</span>' + (how ? '（' + how + '）' : ''); };

  // ── 二、訓練所 ──
  DB.maps[ROOM] = [];
  try { W.__afkNoOfflineMaps = (W.__afkNoOfflineMaps || []).concat([ROOM]); } catch (e) {}
  try { SPECIAL_AREA_BG[ROOM] = 'assets/area/1920x1080/新兵修練場.jpg'; } catch (e) {}
  try { if (typeof MAP_DESC !== 'undefined' && !MAP_DESC[ROOM]) MAP_DESC[ROOM] = '扎爾用靈魂石叫出頭目的訓練所。只容得下你一個人。'; } catch (e) {}
  try { if (typeof SANCTUARY_MAP_NAMES !== 'undefined') SANCTUARY_MAP_NAMES[ROOM] = ROOM_N; } catch (e) {}
  var run = null;   // { boss, from, uid, done }
  var inRoom = function () { return typeof mapState !== 'undefined' && mapState && mapState.current === ROOM; };
  var busy = function () {
    var s = S(), p = P(), cur = (typeof mapState !== 'undefined' && mapState) ? mapState.current || '' : '';
    if (!p) return '請先進入遊戲。';
    if (p.classicMode) return '經典模式不能使用靈魂石。';
    if (!on()) return '靈魂石系統已關閉（外掛開關）。';
    if (p.dead) return '倒下的狀態不能使用。';
    if (cur === ROOM) return '已經在訓練所裡了。';
    if (s.riftRun || s.dreamStar || s.prideClimb || s.oblivion || s.antharas || s._afkFinal || s.pvpDuel) return '正在進行副本或挑戰，先結束再使用。';
    try { if (typeof isSiegeArea === 'function' && isSiegeArea(cur)) return '攻城中不能使用。'; } catch (e) {}
    try { if (typeof KING_ROOMS !== 'undefined' && KING_ROOMS[cur]) return '軍王之室裡不能使用。'; } catch (e) {}
    try { if (typeof PURE_BOSS_MAPS !== 'undefined' && PURE_BOSS_MAPS.indexOf(cur) >= 0) return '頭目房裡不能使用。'; } catch (e) {}
    try { var C = W.AFK_CARD_COMBAT; if (C && C.inDungeon && C.inDungeon()) return '副本裡不能使用。'; } catch (e) {}
    if (/^(afk_traitor_whisper|afk_hardin_time|afk_giltas_altar|afk_flame_depth|afk_halpas_nest|afk_final_sea|rift_battle)$/.test(cur)) return '副本裡不能使用。';
    var ps = p.statuses || {};
    if (ps.stone > 0 || ps.paralyze > 0 || ps.freeze > 0 || ps.stun > 0 || ps.sleep > 0) return '目前無法行動。';
    return null;
  };
  var bench = function () { var p = P(); if (!p || p._afkSoulBench) return; p._afkSoulBench = (p.allies || []).slice(); p.allies = []; };
  var unbench = function (quiet) {
    var p = P(); if (!p || !p._afkSoulBench) return false;
    var back = p._afkSoulBench; delete p._afkSoulBench;
    p.allies = back.concat((p.allies || []).filter(function (a) { return back.indexOf(a) < 0; }));
    try { recomputeStats(); } catch (e) {}
    if (!quiet && back.length) sys('<span class="text-sky-300">傭兵回到了隊伍（' + back.length + ' 人）。</span>');
    return true;
  };
  // 11-29 Ping：一次可以扣 1～5 顆、同時叫出 1～5 隻（同一種王）。格子順序：中間先放，再往兩邊、後排
  var SLOTS = [1, 0, 2, 3, 4];
  var soulN = function () { var p = P(), n = Math.floor(Number(p && p.afkSoulN) || 1); return Math.max(1, Math.min(5, n)); };
  var placeMany = function (id, n) { var first = null; for (var i = 0; i < n; i++) { var m = place(id, SLOTS[i]); if (m && !first) first = m; } return first; };
  var place = function (id, idx) {
    if (idx == null) idx = 1;
    var base = DB.mobs[id], B = W.__afkLore && W.__afkLore.boss;
    try { if (MB.test(id) && W.__afkMapBoss && W.__afkMapBoss.scaledFor) base = W.__afkMapBoss.scaledFor(id) || base; } catch (e) {}
    var m;
    if (B && B.place) m = B.place(idx, base, { mobId: id, _afkSoul: true });
    else {
      m = Object.assign(JSON.parse(JSON.stringify(base)), { mobId: id, _afkSoul: true });
      mapState.mobs[idx] = Object.assign(m, { curHp: m.hp, uid: uid(), _born: ++_mobBornSeq, _bornMs: Date.now(), _magCd: {}, justHit: false, st: newMobStatus() });
      try { if (typeof applySherineBuff === 'function') applySherineBuff(idx); } catch (e) {}
      m = mapState.mobs[idx]; try { if (m.hard && typeof initHardSkin === 'function') initHardSkin(m); } catch (e) {}
    }
    return m;
  };
  var showBattle = function () {
    try {
      var mapPanel = document.getElementById('town-view').parentElement;
      document.getElementById('battle-view').classList.remove('hidden');
      document.getElementById('combat-log-panel').classList.remove('hidden');
      document.getElementById('town-view').classList.add('hidden');
      document.getElementById('town-view').classList.remove('flex');
      mapPanel.classList.remove('flex-1', 'overflow-hidden');
    } catch (e) {}
  };
  // 連續挑戰（玩家 2026-11-02 19:23）：打倒後自動用下一顆同一個王的靈魂石，直到用完；扎爾那裡可以關掉
  var chainOn = function () { var p = P(); return !p || p.afkSoulChain !== false; };
  var enter = function (bossId, want) {
    var p = P(), why = busy(); if (why) { sys('<span class="text-amber-300">' + esc(why) + '</span>'); return false; }
    var sid = PREFIX + bossId, n = Math.max(1, Math.min(5, Math.floor(Number(want) || soulN()), countOf(sid)));
    if (!DB.mobs[bossId] || !take(sid, n)) { sys('<span class="text-amber-300">背包裡沒有這顆靈魂石。</span>'); return false; }
    try { if (typeof mercenaryRoleBattleBlocked === 'function' && mercenaryRoleBattleBlocked(ROOM)) { give(sid, n); return false; } } catch (e) {}
    try { if (typeof closeNpcInteraction === 'function') closeNpcInteraction(); } catch (e) {}
    try { if (typeof closeWarehouseWindow === 'function') closeWarehouseWindow(); } catch (e) {}
    try { if (typeof saveSiegeBossHp === 'function') saveSiegeBossHp(); } catch (e) {}
    var from = mapState.current || HOME;
    bench();
    mapState.current = ROOM;
    mapState.mobs = [null, null, null, null, null]; mapState.spawnAt = [null, null, null, null, null];
    mapState.targetIdx = -1; mapState.forceBoss = false;
    var m = placeMany(bossId, n);
    run = { boss: bossId, from: from, uid: m && m.uid, n: n, done: false, t0: tk() };
    p._afkSoulRun = { boss: bossId, from: from, n: n };
    p.afkSoulStats = p.afkSoulStats || { used: 0, won: 0 }; p.afkSoulStats.used += n;
    if (n > 1) sys('<span class="font-bold" style="color:#e879f9">' + n + ' 顆靈魂石一起碎成了紫色的煙。煙散去的時候，' + n + ' 隻' + esc(DB.mobs[bossId].n) + '（Lv' + DB.mobs[bossId].lv + '）把你團團圍住。</span>');
    else sys('<span class="font-bold" style="color:#e879f9">靈魂石碎成了紫色的煙。煙散去的時候，' + esc(DB.mobs[bossId].n) + '（Lv' + DB.mobs[bossId].lv + '）就站在你面前——這裡只有你們兩個。</span>');
    try { if (typeof _vfxClearAll === 'function') _vfxClearAll(); } catch (e) {}
    try { if (typeof auditReset === 'function') auditReset(); } catch (e) {}
    showBattle();
    try { if (typeof applyAreaBackground === 'function') applyAreaBackground(); } catch (e) {}
    try { if (m && typeof vfxBossEntrance === 'function' && !S().ff) vfxBossEntrance(m); } catch (e) {}
    try { recomputeStats(); renderMobs(); syncMapSelectors(); updateUI(); renderTabs(true); saveGame(); } catch (e) {}
    return true;
  };
  var leave = function (to) {
    var p = P(); run = null; if (p) delete p._afkSoulRun;
    unbench();
    try { setMapSelectors(to && to !== ROOM ? to : HOME); changeMap(true); } catch (e) { try { setMapSelectors(HOME); changeMap(true); } catch (e2) {} }
    try { saveGame(); } catch (e) {}
  };
  var bossAlive = function () { return (mapState.mobs || []).some(function (m) { return m && m._afkSoul && !m._dead && m.curHp > 0; }); };
  var step = function () {
    var p = P(); if (!p) return;
    if (!inRoom()) {   // 離開訓練所（倒下回村、自己換地圖）：傭兵歸隊
      if (p._afkSoulBench || p._afkSoulRun) { run = null; delete p._afkSoulRun; unbench(); }
      return;
    }
    if (!run) { run = { boss: p._afkSoulRun && p._afkSoulRun.boss, from: (p._afkSoulRun && p._afkSoulRun.from) || HOME, n: (p._afkSoulRun && p._afkSoulRun.n) || 1, done: false, t0: tk() }; }
    if (run.done || bossAlive()) return;
    run.done = true;
    p.afkSoulStats = p.afkSoulStats || { used: 0, won: 0 }; p.afkSoulStats.won += run.n || 1;
    var sid = PREFIX + run.boss, left = run.boss ? countOf(sid) : 0, r0 = run;
    if (chainOn() && left > 0 && DB.mobs[run.boss]) {
      sys('<span class="text-yellow-300 font-bold">🏆 ' + esc(DB.mobs[run.boss].n) + ' 的魂魄散成了紫色的煙。</span>還有 ' + left + ' 顆它的靈魂石——3 秒後再叫' + (Math.min(r0.n || 1, left) > 1 ? ' ' + Math.min(r0.n || 1, left) + ' 隻' : '') + '出來。');
      setTimeout(function () {
        try {
          if (!inRoom() || run !== r0 || P().dead) return;
          var k = Math.min(r0.n || 1, countOf(sid));
          if (!(k > 0) || !take(sid, k)) { leave(r0.from); return; }
          mapState.mobs = [null, null, null, null, null]; mapState.spawnAt = [null, null, null, null, null]; mapState.targetIdx = -1;
          var m = placeMany(r0.boss, k); r0.uid = m && m.uid; r0.n = k; r0.done = false;
          var q = P(); q.afkSoulStats = q.afkSoulStats || { used: 0, won: 0 }; q.afkSoulStats.used += k; if (q._afkSoulRun) q._afkSoulRun.n = k;
          sys('<span class="font-bold" style="color:#e879f9">' + (k > 1 ? '又有 ' + k + ' 顆靈魂石碎成紫煙——' + k + ' 隻' : '又一顆靈魂石碎成紫煙——') + esc(DB.mobs[r0.boss].n) + '再次站在你面前。（還剩 ' + countOf(sid) + ' 顆）</span>');
          try { if (m && typeof vfxBossEntrance === 'function' && !S().ff) vfxBossEntrance(m); } catch (e) {}
          try { renderMobs(); updateUI(); renderTabs(true); saveGame(); } catch (e) {}
        } catch (e) { console.warn('[AFK-soulstone] chain', e); }
      }, BACK_MS);
      return;
    }
    sys('<span class="text-yellow-300 font-bold">🏆 ' + esc((DB.mobs[run.boss] || {}).n || '頭目') + ' 的魂魄散成了紫色的煙。3 秒後回到原本的地方。</span>');
    setTimeout(function () { try { if (inRoom() && run === r0) leave(r0.from); } catch (e) {} }, BACK_MS);
  };
  // 訓練所不自己出怪
  if (typeof W.spawnMob === 'function') {
    var oSpawn = W.spawnMob;
    W.spawnMob = function (idx) { if (inRoom()) { if (mapState.mobs[idx] && mapState.mobs[idx]._dead) mapState.mobs[idx] = null; return; } return oSpawn.apply(this, arguments); };
    try { (0, eval)('spawnMob = window.spawnMob'); } catch (e) {}
  }
  if (typeof W.tick === 'function') {
    var oTick = W.tick;
    W.tick = function () { var r = oTick.apply(this, arguments); try { step(); } catch (e) { console.warn('[AFK-soulstone]', e); } return r; };
    try { (0, eval)('tick = window.tick'); } catch (e) {}
  }
  // 讀檔：還在訓練所裡（或傭兵還沒歸隊）就結束這次挑戰
  if (typeof W.loadGame === 'function') {
    var oLoad = W.loadGame;
    W.loadGame = function () {
      var r = oLoad.apply(this, arguments);
      try { swapLegacy(); } catch (e) {}
      try {
        var p = P(); run = null;
        if (p && (p._afkSoulBench || p._afkSoulRun || inRoom())) {
          delete p._afkSoulRun; unbench(true);
          if (inRoom()) setTimeout(function () { try { if (inRoom()) { setMapSelectors(HOME); changeMap(true); sys('<span class="text-slate-300">訓練所的門在你離開時關上了。傭兵都回到了隊伍。</span>'); } } catch (e) {} }, 0);
        }
      } catch (e) {}
      return r;
    };
    try { (0, eval)('loadGame = window.loadGame'); } catch (e) {}
  }

  // 已停用頭目的靈魂石（11-01 18:23 版本發出去的）：換成一顆隨機的靈魂石
  var swapLegacy = function () {
    var p = P(); if (!p || !p.inv) return 0;
    var n = 0;
    p.inv.slice().forEach(function (it) { if (it && isLegacy(it.id)) { var c = Math.max(1, Number(it.cnt) || 1); n += c; var i = p.inv.indexOf(it); if (i >= 0) p.inv.splice(i, 1); } });
    if (!n) return 0;
    var got = []; for (var k = 0; k < n; k++) { var sid = randomStone(); give(sid, 1); got.push(sid); }
    sys('<span class="text-fuchsia-300">扎爾：「有些頭目的魂魄我已經不收了。」——' + n + ' 顆停用的靈魂石換成了 ' + got.map(function (x) { return stoneLine(x); }).join('、') + '。</span>');
    return n;
  };

  // 背包使用
  var ask = function (it) {
    var d = DB.items[it.id], bid = d.soulBoss, m = DB.mobs[bid];
    var why = busy(); if (why) { sys('<span class="text-amber-300">' + esc(why) + '</span>'); return; }
    var p = P(), nAl = (p.allies || []).length;
    var n = Math.min(soulN(), countOf(it.id));
    var msg = '使用「' + d.n + '」' + (n > 1 ? '×' + n : '') + '？\n\n進入靈魂石訓練所，自己一個人挑戰 ' + (n > 1 ? n + ' 隻' : '') + m.n + '（Lv' + m.lv + '，每隻 HP ' + Number(m.hp || 0).toLocaleString() + '）。'
      + '\n一次叫幾隻（1～5）可以在扎爾的「我的靈魂石」裡設定，現在是 ' + soulN() + ' 隻' + (n < soulN() ? '（你只有 ' + n + ' 顆）' : '') + '。'
      + (nAl ? '\n傭兵 ' + nAl + ' 人留在外面，打完或離開時回到隊伍。' : '') + '\n頭目的能力與掉落物跟原本相同，每隻各自掉落；倒下或離開＝這次挑戰結束（這次扣的靈魂石都會用掉）。'
      + (chainOn() && countOf(it.id) > n ? '\n\n你有 ' + countOf(it.id) + ' 顆：全部打倒後會自動再扣 ' + n + ' 顆再打，直到用完（在扎爾那裡可以關掉連續挑戰）。' : '');
    if (W.AFK_UI && AFK_UI.confirm) AFK_UI.confirm({ title: '靈魂石', message: msg, align: 'left', okText: '進入訓練所', cancelText: '取消', onOk: function () { enter(bid, n); } });
    else if (W.confirm(msg)) enter(bid, n);
  };
  if (typeof W.useItem === 'function') {
    var oUse = W.useItem;
    W.useItem = function (u) {
      var p = P(), it = p && (p.inv || []).find(function (i) { return i && i.uid === u; });
      if (!it || !isStone(it.id)) return oUse.apply(this, arguments);
      if (arguments[1]) return;   // 自動使用（silent）一律不碰靈魂石
      try { if (typeof closeModal === 'function') closeModal(); } catch (e) {}
      ask(it);
    };
    try { (0, eval)('useItem = window.useItem'); } catch (e) {}
  }

  // ── 三、掉落 ──
  var BAD_CAT = { siege: 1, castle: 1, rift: 1 };
  var roll = function (m) {
    var p = P(); if (!m || !ok() || inRoom() || m._afkSoul || m._afkSoulRolled) return;
    m._afkSoulRolled = true;
    var cur = mapState.current || '', s = S();
    if (/^town_/.test(cur) || s.riftRun || s.dreamStar) return;
    var cat = 'wild'; try { if (typeof mapCategoryOf === 'function') cat = mapCategoryOf(cur); } catch (e) {}
    if (m.boss) {
      if (BAD_CAT[cat] || m.siegeEnemy || m.noAttack || m.race === '建築') return;   // 2026-11-03：傲慢之塔的「往上層的樓梯」、遺忘之島傳送門算頭目，每層 5% 送靈魂石
      currentPool();
      var mbId = m._afkMb ? 'afk_mb_' + m._afkMb : m.mobId, own = mbId && MB.test(mbId) && DB.items[PREFIX + mbId] ? PREFIX + mbId : null;   // 王者系列：掉牠自己的靈魂石
      if (Math.random() < RATE.boss) { var sid = own || randomStone(); give(sid, 1); sys(esc(m.n) + ' 的身上掉出了 ' + stoneLine(sid) + '！'); }
      return;
    }
    if ((m.lv || 0) < RATE.minLv || BAD_CAT[cat] || m.race === '血盟' || m.trollPlayer) return;
    if (Math.random() < RATE.stone) { var sid2 = randomStone(); give(sid2, 1); sys(esc(m.n) + ' 的身上掉出了 ' + stoneLine(sid2) + '！'); }
    if (Math.random() < RATE.shard) give(SHARD, 1);
  };
  // 失去光芒的傳說裝備：每件傳說裝備（遺物除外）各有一個「失去光芒的」版本，只能拿去給扎爾做靈魂石。
  //   掉落：怪物的掉落表裡有那件傳說裝備，就另外照「傳說裝備機率 ×5（最多 20%）」掉它失去光芒的版本（各自判定）。
  var DULL = 'afk_dull_', DULL_K = 5, DULL_CAP = 20;
  var isLegendGear = function (d) { return !!(d && d.legend && !d.relic && ['wpn', 'arm', 'acc'].indexOf(d.type) >= 0); };
  var isDull = function (id) { var d = id && DB.items[id]; return !!(d && d.afkDullOf); };
  var dullSrc = null;   // 怪物名字 → [[失去光芒的 id, 機率%]]
  var buildDull = function () {
    Object.keys(DB.items).forEach(function (id) {
      var d = DB.items[id]; if (!isLegendGear(d) || DB.items[DULL + id]) return;
      var img = d.img; try { if (!img && typeof getIconUrl === 'function') img = getIconUrl(d); } catch (e) {}
      DB.items[DULL + id] = { n: '失去光芒的' + d.n, type: 'etc', req: 'all', p: 100, gachaWeight: 0, noUse: true, afkDullOf: id, c: 'text-slate-400', img: img || ICON,
        d: '光芒褪盡的「' + d.n + '」，已經不能裝備。席琳神殿的扎爾收 ' + COST.legend + ' 件（哪一種都可以），換一顆隨機的靈魂石。' };
      try { if (typeof ITEM_WEIGHTS !== 'undefined' && ITEM_WEIGHTS[DB.items[DULL + id].n] == null) ITEM_WEIGHTS[DB.items[DULL + id].n] = 1; } catch (e) {}
    });
    dullSrc = {};
    try {
      Object.keys(MOB_DROPS).forEach(function (n) {
        (MOB_DROPS[n] || []).forEach(function (e) {
          var id = Array.isArray(e) ? e[0] : null, pct = Array.isArray(e) ? Number(e[1]) || 0 : 0;
          if (!id || !isLegendGear(DB.items[id]) || !(pct > 0) || !DB.items[DULL + id]) return;
          (dullSrc[n] = dullSrc[n] || []).push([DULL + id, Math.min(DULL_CAP, pct * DULL_K)]);
        });
      });
    } catch (e) {}
  };
  buildDull();
  W.addEventListener('load', buildDull);
  var rollDull = function (m) {
    if (!m || !ok() || m._afkDullRolled) return;
    m._afkDullRolled = true;
    var list = dullSrc && dullSrc[m.n]; if (!list) return;
    list.forEach(function (x) {
      if (Math.random() * 100 < x[1]) { give(x[0], 1); sys(esc(m.n) + ' 的身上掉出了 <span class="text-slate-300 font-bold">' + esc(DB.items[x[0]].n) + '</span>。'); }
    });
  };
  if (typeof W.killMob === 'function') {
    var oKill = W.killMob;
    W.killMob = function (idx) {
      var m = (typeof mapState !== 'undefined' && mapState && mapState.mobs) ? mapState.mobs[idx] : null;
      var trainingBoss = m && !m._dead && m._afkSoul && inRoom() && MB.test(m.mobId)
        ? W.__afkMapBoss?.BY[m.mobId.replace(MB, '')] : null;
      var r = oKill.apply(this, arguments);
      if (trainingBoss && m._dead) W.__afkBossCardKill?.(trainingBoss, m);
      try { if (m && (m._dead || !(m.curHp > 0) || mapState.mobs[idx] !== m)) { roll(m); rollDull(m); } } catch (e) {}
      return r;
    };
    try { (0, eval)('killMob = window.killMob'); } catch (e) {}
  }

  // ── 四、製作 ──
  var dullList = function () { var p = P(); return p ? (p.inv || []).filter(function (it) { return it && isDull(it.id); }) : []; };
  var dullCount = function () { return dullList().reduce(function (t, it) { return t + Math.max(1, Number(it.cnt) || 1); }, 0); };
  var craftShard = function (n) {
    n = Math.max(1, Math.floor(n || 1));
    if (!ok()) return 0;
    var made = [];
    for (var i = 0; i < n; i++) { if (!take(SHARD, COST.shard)) break; var sid = randomStone(); give(sid, 1); made.push(sid); }
    if (made.length) { sys('扎爾把 ' + (COST.shard * made.length) + ' 個靈魂石碎片揉成了 ' + made.map(function (x) { return stoneLine(x); }).join('、') + '。'); try { saveGame(); } catch (e) {} }
    return made.length;
  };
  // 失去光芒的傳說裝備 ×10（哪一種都可以）→ 隨機靈魂石 ×1；先用背包裡數量最多的
  var craftDull = function (n) {
    n = Math.max(1, Math.floor(n || 1));
    if (!ok()) return 0;
    var made = [];
    for (var i = 0; i < n; i++) {
      if (dullCount() < COST.legend) break;
      var need = COST.legend;
      var list = dullList().sort(function (a, b) { return (Number(b.cnt) || 1) - (Number(a.cnt) || 1); });
      for (var j = 0; j < list.length && need > 0; j++) { var c = Math.max(1, Number(list[j].cnt) || 1), u = Math.min(c, need); take(list[j].id, u); need -= u; }
      var sid = randomStone(); give(sid, 1); made.push(sid);
    }
    if (made.length) { sys('扎爾把 ' + (COST.legend * made.length) + ' 件失去光芒的傳說裝備熔成了 ' + made.map(function (x) { return stoneLine(x); }).join('、') + '。'); try { saveGame(); } catch (e) {} }
    return made.length;
  };

  // ── 五、扎爾 ──
  try { if (typeof NPC_SPR !== 'undefined') NPC_SPR.afk_zal = { g: 'afk_zal', f: 8, w: 8 }; } catch (e) {}
  if (W.__afkLore && W.__afkLore.addNpc) W.__afkLore.addNpc(HOME, { id: NPC_ID, n: NPC_N, title: '靈魂石', type: 'afk', classicHide: true,
    d: '把頭目的魂魄封進石頭裡的惡魔。拿靈魂石來，他就替你打開訓練所的門。' }, 'afk_zal', [76, 68]);   // Ping 11-12 席琳神殿重排
  var ui = { tab: 'mine' };
  var CSS_ID = 'afk-zal-css';
  var css = function () {
    if (document.getElementById(CSS_ID)) return;
    var st = document.createElement('style'); st.id = CSS_ID;
    st.textContent = '#afk-zal .zs-say{color:#e9d5ff;font-size:14px;line-height:1.6;margin-bottom:10px}'
      + '#afk-zal .zs-tabs{display:flex;flex-wrap:nowrap;gap:6px;margin-bottom:10px;overflow-x:auto;overscroll-behavior-x:contain;-webkit-overflow-scrolling:touch}#afk-zal .zs-tabs>button{flex:0 0 auto;white-space:nowrap}'
      + '#interaction-content #afk-zal button.zs-tab{padding:6px 12px;font-size:14px;font-weight:700;border-radius:6px;border:1px solid #6b21a8 !important;background:#1e1b2e !important;color:#d8b4fe !important}'
      + '#interaction-content #afk-zal button.zs-tab.on{background:linear-gradient(180deg,#7e22ce,#4c1d95) !important;border-color:#e879f9 !important;color:#fdf4ff !important}'
      + '#afk-zal .zs-row{display:flex;align-items:center;gap:8px;padding:6px 8px;border:1px solid #3b2a4f;border-radius:6px;background:#15121c;margin-bottom:5px;font-size:13px;color:#e5e7eb}'
      + '#afk-zal .zs-row img{width:26px;height:26px;object-fit:contain;image-rendering:pixelated}'
      + '#afk-zal .zs-row .zs-n{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'
      + '#afk-zal .zs-row .zs-lv{color:#94a3b8;font-size:12px;white-space:nowrap}'
      + '#interaction-content #afk-zal button.zs-go{padding:4px 10px;border-radius:5px;font-size:13px;font-weight:700;border:1px solid #c026d3 !important;background:#701a75 !important;color:#fdf4ff !important}'
      + '#interaction-content #afk-zal button.zs-go:disabled{opacity:.45;cursor:not-allowed}'
      + '#afk-zal .zs-card{border:1px solid #4c1d95;border-radius:8px;padding:10px;margin-bottom:8px;background:#120f19}'
      + '#afk-zal .zs-card b{color:#f0abfc}#afk-zal .zs-note{font-size:12px;color:#94a3b8;line-height:1.6}'
      + '#afk-zal .zs-empty{color:#94a3b8;font-size:13px;padding:8px}';
    document.head.appendChild(st);
  };
  var mine = function () {
    var p = P(), seen = {}, out = [];
    (p.inv || []).forEach(function (it) { if (!it || !isStone(it.id) || seen[it.id]) return; seen[it.id] = 1; out.push({ id: it.id, uid: it.uid, cnt: countOf(it.id), m: DB.mobs[DB.items[it.id].soulBoss] }); });
    out.sort(function (a, b) { return ((b.m && b.m.lv) || 0) - ((a.m && a.m.lv) || 0); });
    return out;
  };
  var render = function (div) {
    currentPool();
    var p = P(); if (!div || !p) return;
    if (!ok()) { div.innerHTML = '<div class="text-sm text-slate-300">「……今天不做生意。」</div>'; return; }
    css();
    var h = '<div id="afk-zal"><div class="zs-say">「頭目死了，魂魄還會在世上徘徊。我把它們封進石頭裡——想再打一次，拿石頭來。訓練所只容得下一個人，你的傭兵就在外面等著吧。」</div>'
      + '<div class="zs-tabs"><button type="button" class="btn zs-tab' + (ui.tab === 'mine' ? ' on' : '') + '" data-zs="tab:mine">我的靈魂石</button>'
      + '<button type="button" class="btn zs-tab' + (ui.tab === 'craft' ? ' on' : '') + '" data-zs="tab:craft">製作</button>'
      + '<button type="button" class="btn zs-tab' + (ui.tab === 'info' ? ' on' : '') + '" data-zs="tab:info">說明</button>'
      + (W.LineageClassUI ? '<button type="button" class="btn zs-tab" data-zs="souls:open" aria-haspopup="dialog">角色封魂・八格魂魄</button>' : '') + '</div>';
    var why = busy();
    if (ui.tab === 'mine') h += '<div class="zs-say" style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap"><span>連續挑戰：打倒後自動用下一顆同一個王的靈魂石，直到用完。</span>'
      + '<button type="button" class="btn zs-tab' + (chainOn() ? ' on' : '') + '" data-zs="chain:1">' + (chainOn() ? '開' : '關') + '</button></div>';
    if (ui.tab === 'mine') { var sn = soulN(); h += '<div class="zs-say" style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap"><span>一次叫幾隻：一次扣幾顆同一個王的靈魂石，同時叫出那麼多隻。</span><span style="display:flex;gap:4px">';
      for (var qn = 1; qn <= 5; qn++) h += '<button type="button" class="btn zs-tab' + (sn === qn ? ' on' : '') + '" data-zs="num:' + qn + '">' + qn + '</button>';
      h += '</span></div>'; }
    if (ui.tab === 'mine') {
      var list = mine();
      if (!list.length) h += '<div class="zs-empty">背包裡沒有靈魂石。Lv60 以上的怪物與頭目偶爾會掉，也可以在「製作」用碎片或失去光芒的傳說裝備換。</div>';
      list.forEach(function (r) {
        h += '<div class="zs-row"><img src="' + esc(ICON) + '" alt=""><span class="zs-n">' + esc(r.m ? r.m.n : r.id) + ' ×' + r.cnt + '</span><span class="zs-lv">Lv' + (r.m ? r.m.lv : '?') + '</span>'
          + '<button type="button" class="btn zs-go" data-zs="use:' + esc(r.uid) + '"' + (why ? ' disabled title="' + esc(why) + '"' : '') + '>召喚</button></div>';
      });
    } else if (ui.tab === 'craft') {
      var sh = countOf(SHARD), lg = dullCount();
      h += '<div class="zs-card"><b>靈魂石碎片 ×' + COST.shard + ' → 隨機靈魂石 ×1</b><div class="zs-note">你有 ' + sh.toLocaleString() + ' 個碎片。</div>'
        + '<div style="display:flex;gap:6px;margin-top:6px"><button type="button" class="btn zs-go" data-zs="shard:1"' + (sh < COST.shard ? ' disabled' : '') + '>做 1 顆</button>'
        + '<button type="button" class="btn zs-go" data-zs="shard:10"' + (sh < COST.shard * 10 ? ' disabled' : '') + '>做 10 顆</button></div></div>';
      h += '<div class="zs-card"><b>失去光芒的傳說裝備 ×' + COST.legend + ' → 隨機靈魂石 ×1</b><div class="zs-note">你有 ' + lg + ' 件（哪一種都可以）。打倒會掉傳說裝備的怪物時，另外會掉它「失去光芒的」版本。</div>'
        + '<div style="display:flex;gap:6px;margin-top:6px"><button type="button" class="btn zs-go" data-zs="dull:1"' + (lg < COST.legend ? ' disabled' : '') + '>做 1 顆</button>'
        + '<button type="button" class="btn zs-go" data-zs="dull:10"' + (lg < COST.legend * 10 ? ' disabled' : '') + '>做 10 顆</button></div></div>';
    } else {
      h += '<div class="zs-card zs-note">'
        + '‧遊戲原本的頭目（野外王、軍王、傲慢之塔與支配者、冰之女王、底比斯、提卡爾、日出之國…）與謀叛者的低語、哈汀的時空的頭目，以及王者系列（地圖王、副本王），各有一種靈魂石，共 <b>' + BOSSES.length + '</b> 種（四龍、世界事件、地區霸主沒有）。<br>'
        + '‧使用＝進入<b>' + ROOM_N + '</b>，自己一個人挑戰那隻頭目（「我的靈魂石」可以設定一次扣 1～5 顆、同時叫出 1～5 隻）；傭兵留在外面，打完或離開就歸隊。頭目的能力、掉落物跟原本一樣（訓練所裡不會再掉靈魂石）。<br>'
        + '‧打倒後 3 秒回到原本的地方；倒下或自己換地圖＝挑戰結束。<br>'
        + '‧取得：Lv' + RATE.minLv + ' 以上的怪物 ' + (RATE.stone * 100) + '% 掉隨機靈魂石、' + (RATE.shard * 100) + '% 掉靈魂石碎片；頭目 ' + (RATE.boss * 100) + '% 掉隨機靈魂石；王者系列（地圖王、副本王）' + (RATE.boss * 100) + '% 掉牠自己的靈魂石（攻城、時空裂痕、暗夢星迴不掉）。<br>'
        + '‧製作：碎片 ×' + COST.shard + '，或失去光芒的傳說裝備 ×' + COST.legend + '，各換一顆隨機靈魂石（全部 ' + BOSSES.length + ' 種平均抽，王者系列也抽得到）。'
        + (p.afkSoulStats ? '<br>‧你已經用過 ' + p.afkSoulStats.used + ' 顆，打倒 ' + p.afkSoulStats.won + ' 次。' : '') + '</div>';
    }
    h += '</div>';
    div.innerHTML = h;
    div.onclick = function (ev) {
      var b = ev.target.closest('[data-zs]'); if (!b || b.disabled) return;
      var v = b.getAttribute('data-zs'), k = v.slice(0, v.indexOf(':')), a = v.slice(v.indexOf(':') + 1);
      if (k === 'souls') { if (W.LineageClassUI) W.LineageClassUI.open('souls'); return; }
      if (k === 'tab') { ui.tab = a; render(div); return; }
      if (k === 'num') { var pn = P(); pn.afkSoulN = Math.max(1, Math.min(5, Number(a) || 1)); try { saveGame(); } catch (e) {} render(div); return; }
      if (k === 'chain') { var pc = P(); pc.afkSoulChain = !chainOn(); try { saveGame(); } catch (e) {} render(div); return; }
      if (k === 'use') { var it = (P().inv || []).find(function (i) { return i && i.uid === a; }); if (it) ask(it); return; }
      if (k === 'shard') { craftShard(Number(a) || 1); try { renderTabs(true); } catch (e) {} render(div); return; }
      if (k === 'dull') { craftDull(Number(a) || 1); try { renderTabs(true); } catch (e) {} render(div); return; }
    };
  };
  if (typeof W.interactNPC === 'function') {
    var oNpc = W.interactNPC;
    W.interactNPC = function (npcId) {
      var r = oNpc.apply(this, arguments);
      try { if (npcId === NPC_ID) { var div = document.getElementById('interaction-content'); if (div) render(div); } } catch (e) { console.warn('[AFK-soulstone] ui', e); }
      return r;
    };
    try { (0, eval)('interactNPC = window.interactNPC'); } catch (e) {}
  }

  W.__afkSoulStone = { PREFIX: PREFIX, ROOM: ROOM, NPC_ID: NPC_ID, RATE: RATE, COST: COST, bosses: function () { return currentPool().slice(); }, eligible: eligible, enter: enter, leave: leave, step: step,
    roll: roll, craftShard: craftShard, craftDull: craftDull, dullCount: dullCount, dullSrc: function () { return dullSrc; }, DULL: DULL, isLegacy: isLegacy, randomStone: randomStone, busy: busy, render: render, run: function () { return run; }, unbench: unbench, swapLegacy: swapLegacy };
})();

}catch(e){try{console.error("[pack] afk-soulstone.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-guardup.js */
/* ============================================================================
 * afk-guardup.js — 佐姆格：守衛強化（玩家 2026-11-02 22:15 提出，23:58 確認設計通關）
 *
 *   亞丁的佐姆格用靈魂石（哪一隻頭目的都可以）強化你的城堡護衛；六種生存能力各自 0～10 階。
 *   每階費用：從 n 階升到 n+1 階要 1 + 2n 顆（1、3、5…19），一種升滿 100 顆，六種全滿 600 顆。
 *   扣靈魂石：先扣持有數量最多的那一種，上鎖的不扣。
 *   每個角色各自記錄（player.afkGuardUp），換城、遣散都不會消失。經典模式不開放。
 *   套用：七城部隊、聖十字近衛、聖十字禁衛軍、禁衛長密令招來的近衛。
 *
 *   一、堅韌體魄：最大 HP 每階 +5%（10 階 +50%）
 *   二、鐵壁：受到的物理傷害每階 −2%（10 階 −20%）
 *   三、魔法護符：受到的魔法傷害每階 −2%（10 階 −20%）
 *   四、戰地急救：每 5 秒回復最大 HP 每階 1%（10 階 10%）；倒下時不回復
 *   五、不屈意志：受到致命傷害時留 1 HP；冷卻 65 − 5 × 階數 秒（1 階 60 秒、10 階 15 秒），每名守衛各自計算
 *   六、迅速歸隊：倒下後回來的時間每階 −2 秒（30 → 10 秒），回來時滿血
 *   禁衛軍的聖十字之盾替你擋傷害時，扣在禁衛軍身上的量吃鐵壁與魔法護符的平均減免；不屈意志發動時多出來的傷害不轉給你。
 *   禁衛軍代死（你受到致命傷害時禁衛軍代替你倒下）不會被不屈意志擋掉。
 *   2026-11-03：不屈意志多兩段（player.afkGuardUp.undyStage，1～3）：
 *     第一段 不屈意志＝原本的效果；第二段 無妄意志＝效果 ×3，第三段 星途意志＝效果 ×5。
 *     「效果 ×N」＝發動頻率 ×N：冷卻 ÷N（10 階：15 秒 → 5 秒 → 3 秒；1 階：60 → 20 → 12 秒）；留下 1 HP 不變。
 *     進第二段：破空石 ×5＋解命石 ×5；進第三段：殷海薩的憎恨 ×1，而且要用完星途遠征的星門次數，或兩項基本能力已達 200（fixE）。不屈意志至少 1 階才能進段。
 *     2026-11-03 21:57 改：「星途遠征」條件＝目前世界的星門次數用完（喬斯達「我只能為你開啟 N 次星門」：一般 50／瘋狂席琳 80／席琳夢域鏡 110，
 *       已開啟＝該世界喝過的星辰藥水 afkStar.pts[世界]）；原本是 afkStar.clears ≥ 1。殷海薩的憎恨照舊（二轉決戰必掉一次）。
 *     殷海薩的憎恨：二轉決戰（第二次轉生前的死亡女神）打倒席琳時必掉 1 個。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window, T = W.AFK_TOGGLES;
  if (T && T.register) T.register({ id: 'guardup', name: '佐姆格守衛強化', group: '遊戲內容', seal: true,
    desc: '亞丁的佐姆格用靈魂石強化城堡護衛：堅韌體魄、鐵壁、魔法護符、戰地急救、不屈意志、迅速歸隊，各 10 階' });
  var on = function () { var p = P(); return (!T || T.enabled('guardup')) && !!(p && !p.classicMode); };
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var esc = function (x) { return String(x == null ? '' : x).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var sys = function (h) { try { if (typeof logSys === 'function') logSys(h); } catch (e) {} };
  var clog = function (h) { try { if (!(typeof state !== 'undefined' && state && state.ff) && typeof logCombat === 'function') logCombat(h, 'magic', 'summon'); } catch (e) {} };

  var MAX = 10, NPC = 'npc_zomg';
  var ABIL = [
    { k: 'hp', n: '堅韌體魄', per: 5, unit: '%', d: function (l) { return '最大 HP +' + (5 * l) + '%'; } },
    { k: 'phys', n: '鐵壁', per: 2, d: function (l) { return '受到的物理傷害 −' + (2 * l) + '%'; } },
    { k: 'magic', n: '魔法護符', per: 2, d: function (l) { return '受到的魔法傷害 −' + (2 * l) + '%'; } },
    { k: 'heal', n: '戰地急救', per: 1, d: function (l) { return '每 5 秒回復最大 HP ' + l + '%'; } },
    { k: 'undying', n: '不屈意志', d: function (l, st) { return '受到致命傷害時留下 1 HP（冷卻 ' + undyCdS(l, st) + ' 秒）'; } },
    { k: 'rally', n: '迅速歸隊', d: function (l) { return '倒下後 ' + rallySec(l) + ' 秒回來（滿血）'; } }
  ];
  var undyCd = function (l) { return 65 - 5 * l; };
  // 不屈意志的三段：效果 ×1／×3／×5（冷卻 ÷N）
  var STAGE = [null, { n: '不屈意志', k: 1 }, { n: '無妄意志', k: 3, cost: [['afk_void_stone', 5], ['afk_fate_unlock', 5]] }, { n: '星途意志', k: 5, cost: [['afk_einhasad_hate', 1]], star: true }];
  var HATE = 'afk_einhasad_hate';
  var stageOf = function (p) { p = p || P(); if (!p || !on()) return 1; var v = Math.floor(Number(p.afkGuardUp && p.afkGuardUp.undyStage) || 1); return Math.max(1, Math.min(3, v)); };
  var undyCdS = function (l, st) { var k = STAGE[st || stageOf()].k; return Math.round(undyCd(l) / k * 10) / 10; };
  var rallySec = function (l) { return 30 - 2 * l; };
  var costOf = function (lv) { return 1 + 2 * lv; };   // 從 lv 升到 lv+1
  var store = function (p) {
    p = p || P(); if (!p) return null;
    if (!p.afkGuardUp || typeof p.afkGuardUp !== 'object') p.afkGuardUp = {};
    ABIL.forEach(function (a) { var v = Math.floor(Number(p.afkGuardUp[a.k]) || 0); p.afkGuardUp[a.k] = Math.max(0, Math.min(MAX, v)); });
    p.afkGuardUp.undyStage = Math.max(1, Math.min(3, Math.floor(Number(p.afkGuardUp.undyStage) || 1)));
    return p.afkGuardUp;
  };
  var lvOf = function (k) { if (!on()) return 0; var s = store(); return s ? s[k] || 0 : 0; };

  // ── 靈魂石：任何一種都可以，先扣最多的那種 ──
  var isStone = function (id) { var d = id && DB.items[id]; return !!(d && d.eff === 'afk_soulstone' && d.soulBoss && !d.soulLegacy); };
  var stoneCounts = function () {
    var p = P(), o = {}; if (!p) return o;
    (p.inv || []).forEach(function (it) { if (it && !it.lock && isStone(it.id)) o[it.id] = (o[it.id] || 0) + Math.max(1, Math.floor(Number(it.cnt) || 1)); });
    return o;
  };
  var stoneTotal = function () { var o = stoneCounts(); return Object.keys(o).reduce(function (s, k) { return s + o[k]; }, 0); };
  var takeStones = function (n) {
    var p = P(); if (!p || stoneTotal() < n) return false;
    var used = {};
    while (n > 0) {
      var o = stoneCounts(), best = null;
      Object.keys(o).forEach(function (id) { if (!best || o[id] > o[best]) best = id; });
      if (!best) return false;
      for (var j = p.inv.length - 1; j >= 0; j--) {
        var it = p.inv[j]; if (!it || it.id !== best || it.lock) continue;
        it.cnt = Math.max(1, Math.floor(Number(it.cnt) || 1)) - 1; if (it.cnt <= 0) p.inv.splice(j, 1);
        used[best] = (used[best] || 0) + 1; n--; break;
      }
    }
    return used;
  };
  var upgrade = function (k) {
    var p = P(); if (!p) return { ok: false, msg: '請先進入遊戲。' };
    if (!on()) return { ok: false, msg: p.classicMode ? '經典模式不開放守衛強化。' : '守衛強化目前關閉。' };
    var a = ABIL.filter(function (x) { return x.k === k; })[0]; if (!a) return { ok: false, msg: '沒有這項能力。' };
    var s = store(p), lv = s[k];
    if (lv >= MAX) return { ok: false, msg: a.n + '已經是 ' + MAX + ' 階（最高）。' };
    var c = costOf(lv);
    if (stoneTotal() < c) return { ok: false, msg: '靈魂石不夠：升 ' + (lv + 1) + ' 階要 ' + c + ' 顆（目前 ' + stoneTotal() + ' 顆，上鎖的不算）。' };
    var used = takeStones(c); if (!used) return { ok: false, msg: '靈魂石不夠。' };
    s[k] = lv + 1;
    try { if (typeof castleGuardSync === 'function') castleGuardSync(true); } catch (e) {}
    try { saveGame(); } catch (e) {}
    var what = Object.keys(used).map(function (id) { return esc((DB.items[id] || {}).n || id) + ' ×' + used[id]; }).join('、');
    var msg = '佐姆格把靈魂石熔進護衛的盔甲：' + a.n + ' 升到 ' + (lv + 1) + ' 階（' + a.d(lv + 1) + '）。用掉 ' + what + '。';
    sys('<span class="text-amber-300 font-bold">' + msg + '</span>');
    return { ok: true, msg: msg, lv: lv + 1 };
  };

  // ── 不屈意志進段 ──
  var bagCnt = function (id) { var p = P(); return p ? (p.inv || []).reduce(function (a, i) { return a + (i && i.id === id && !i.lock ? Math.max(1, Math.floor(Number(i.cnt) || 1)) : 0); }, 0) : 0; };
  var bagTake = function (id, n) { var p = P(); for (var j = p.inv.length - 1; j >= 0 && n > 0; j--) { var it = p.inv[j]; if (!it || it.id !== id || it.lock) continue; var c = Math.max(1, Math.floor(Number(it.cnt) || 1)), u = Math.min(c, n); n -= u; if (c - u <= 0) p.inv.splice(j, 1); else it.cnt = c - u; } };
  var nmOf = function (id) { return (DB.items[id] && DB.items[id].n) || id; };
  // 星途遠征的星門次數：目前世界已開啟／上限（喬斯達「我只能為你開啟 N 次星門」）
  var starInfo = function (p) { var SR = W.__afkStarRoad; try { if (!SR || !SR.store || !SR.worldOf || !SR.CFG) return null; var w = SR.worldOf(p), cap = Number(SR.CFG.cap[w]) || 0; return { used: Number(SR.store(p).pts[w]) || 0, cap: cap }; } catch (e) { return null; } };
  // 2026-11-03 fixE：兩項基本能力已到 200（星辰藥水不再掉、星門開不出藥水）也算打通星途
  var statsMax = function (p) { var SR = W.__afkStarRoad; try { return !!(SR && SR.noDrop && SR.noDrop(p || P())); } catch (e) { return false; } };
  var starDone = function (p) { var s = starInfo(p); return !!(s && s.cap > 0 && s.used >= s.cap) || statsMax(p); };
  var stageWhy = function (p) {
    p = p || P(); if (!p) return '請先進入遊戲。';
    if (!on()) return p.classicMode ? '經典模式不開放守衛強化。' : '守衛強化目前關閉。';
    var st = stageOf(p), nx = STAGE[st + 1]; if (!nx) return '已經是最後一段。';
    if (!(store(p).undying >= 1)) return '不屈意志至少要 1 階。';
    if (nx.star && !starDone(p)) { var si = starInfo(p); return '要先用完星途遠征的星門次數' + (si ? '（目前 ' + si.used + '／' + si.cap + '）' : '') + '，或兩項基本能力已達 200。'; }
    var miss = nx.cost.filter(function (c) { return bagCnt(c[0]) < c[1]; }).map(function (c) { return nmOf(c[0]) + '還差 ' + (c[1] - bagCnt(c[0])); });
    return miss.length ? miss.join('、') + '。' : '';
  };
  var upStage = function () {
    var p = P(), why = stageWhy(p); if (why) return { ok: false, msg: why };
    var st = stageOf(p), nx = STAGE[st + 1];
    nx.cost.forEach(function (c) { bagTake(c[0], c[1]); });
    store(p).undyStage = st + 1;
    try { saveGame(); } catch (e) {}
    var msg = '佐姆格把' + nx.cost.map(function (c) { return nmOf(c[0]) + ' ×' + c[1]; }).join('、') + '熔進護衛的意志：不屈意志進到第 ' + (st + 1) + ' 段「' + nx.n + '」（效果 ×' + nx.k + '）。';
    sys('<span class="text-amber-300 font-bold">' + msg + '</span>');
    return { ok: true, msg: msg, stage: st + 1 };
  };
  // 殷海薩的憎恨：二轉決戰打倒席琳必掉
  if (typeof DB !== 'undefined' && DB.items && !DB.items[HATE]) DB.items[HATE] = { n: '殷海薩的憎恨', type: 'etc', p: 0, gachaWeight: 0, weight: 0, c: 'text-rose-300', noUse: true, noSell: true, img: 'assets/icons/items/失去光明的靈魂.png',
    d: '光之女神殷海薩對長女席琳的恨意，在席琳倒下的那一刻從死亡之海浮了上來，握在手裡是冰冷的光。二轉決戰打倒死亡女神 席琳時必定得到。亞丁的佐姆格用它把護衛的不屈意志推到最後一段「星途意志」。' };
  try { if (W.AFK_DEX_EXTRA) { W.AFK_DEX_EXTRA.drop('死亡女神 席琳', HATE, 100, '二轉決戰才掉', true); W.AFK_DEX_EXTRA.acq(HATE, '二轉決戰（席琳神殿，席琳夢域鏡的世界）打倒死亡女神 席琳時必掉 1 個。用途：亞丁的佐姆格把守衛強化「不屈意志」推到第三段「星途意志」。'); } } catch (e) {}
  var hookHate = function () {
    var R2 = W.__afkRebirth2; if (!R2 || typeof R2.finish !== 'function' || R2.finish.__afkHate) return;
    var oF = R2.finish;
    R2.finish = function (md, result) {
      var r = oF.apply(this, arguments);
      try { if (md === 'second' && result === 'win' && P() && DB.items[HATE]) { gainItem(HATE, 1, true, true); sys('<span class="font-bold text-rose-300">席琳倒下的地方浮起了一團冰冷的光——你得到「殷海薩的憎恨」。</span>'); } } catch (e) { console.warn('[AFK-guardup] hate', e); }
      return r;
    };
    R2.finish.__afkHate = true;
  };
  hookHate(); W.addEventListener('load', hookHate);

  // ── 一、堅韌體魄 ──
  W.__afkGuardHpMult = function () { return 1 + 0.05 * lvOf('hp'); };

  // ── 二、三：受傷減免（核心的受擊會乘 teamDmgReduceMult，期間暫時再乘一層）──
  var withReduce = function (mult, fn, self, args) {
    if (!(mult < 1)) return fn.apply(self, args);
    var had = Object.prototype.hasOwnProperty.call(W, 'teamDmgReduceMult'), t = W.teamDmgReduceMult;
    W.teamDmgReduceMult = function () { return (typeof t === 'function' ? t.apply(this, arguments) : 1) * mult; };
    try { return fn.apply(self, args); } finally { if (had) W.teamDmgReduceMult = t; else delete W.teamDmgReduceMult; }
  };
  var physMult = function () { return 1 - 0.02 * lvOf('phys'); }, magMult = function () { return 1 - 0.02 * lvOf('magic'); };
  ['enemyAttackGuard', 'applyMobMagicToGuard'].forEach(function (name, i) {
    var o = W[name]; if (typeof o !== 'function') return;
    W[name] = function () { return withReduce(i === 0 ? physMult() : magMult(), o, this, arguments); };
  });
  W.__afkGuardCoverMult = function () { return 1 - 0.01 * (lvOf('phys') + lvOf('magic')); };   // 盾牌：兩項平均

  // ── 五、不屈意志（每名守衛各自冷卻）──
  W.__afkGuardUndying = function (g) {
    var l = lvOf('undying'); if (!l || !g || g._guSac) return false;
    var now = Date.now(); if (g._guUndyAt && now < g._guUndyAt) return false;
    g._guUndyAt = now + undyCdS(l) * 1000;
    clog('<span class="font-bold" style="color:#fcd34d">【' + STAGE[stageOf()].n + '】</span>' + esc(g.form) + ' 咬牙撐住了致命一擊。');
    return true;
  };
  // ── 五、六：倒下時 ──
  if (typeof W._guardDown === 'function') {
    var oDown = W._guardDown;
    W._guardDown = function (s) {
      if (!on() || !s) return oDown.apply(this, arguments);
      if (!s._guSac && W.__afkGuardUndying(s)) { s.hp = 1; s._downed = false; return; }
      var l = lvOf('rally');
      if (!l) return oDown.apply(this, arguments);
      var sec = rallySec(l);
      s.hp = 0; s._downed = true; s._diedAt = Date.now(); s._reviveAt = Date.now() + sec * 1000;
      try { if (typeof _petAnimAct === 'function') _petAnimAct(s, 'death'); } catch (e) {}
      clog('<span class="text-cyan-300">' + esc(s.form) + '</span> 倒下了，將於 ' + sec + ' 秒後自動歸隊。');
    };
    try { (0, eval)('_guardDown = window._guardDown'); } catch (e) {}
  }

  // ── 四、戰地急救：每 5 秒 ──
  if (typeof W.tick === 'function') {
    var oTick = W.tick, lastHeal = 0;
    W.tick = function () {
      var r = oTick.apply(this, arguments);
      try {
        var l = lvOf('heal'), p = P(), t = (typeof state !== 'undefined' && state) ? Number(state.ticks) || 0 : 0;
        if (l && p && t - lastHeal >= 50) {
          lastHeal = t; var any = false;
          (p.guardsV2 || []).forEach(function (g) { if (g && !g._downed && g.hp > 0 && g.hp < g.mhp) { g.hp = Math.min(g.mhp, g.hp + Math.max(1, Math.floor(g.mhp * 0.01 * l))); any = true; } });
          if (any) { try { renderGuardPanel(); } catch (e) {} }
        } else if (t < lastHeal) lastHeal = t;
      } catch (e) {}
      return r;
    };
  }

  // ── 佐姆格介面 ──
  var CSS = '#afk-gu{margin-top:12px;padding:10px;border:1px solid #6b5a3a;border-radius:10px;background:rgba(20,18,26,.92);font-size:13px;color:#d6d3d1}'
    + '#afk-gu .hd{font-weight:bold;color:#f5d28a;font-size:15px}#afk-gu .sub{font-size:12px;color:#a8a29e;margin-top:2px}'
    + '#afk-gu .row{display:grid;grid-template-columns:1fr auto;gap:8px;align-items:center;margin-top:6px;padding:7px 8px;border:1px solid #3f3a46;border-radius:8px;background:rgba(24,22,30,.85)}'
    + '#afk-gu .nm{font-weight:bold;color:#fde68a}#afk-gu .lv{color:#f5d28a;font-size:12px;margin-left:4px}#afk-gu .ef{font-size:12px;color:#cbd5e1}#afk-gu .nx{font-size:11.5px;color:#94a3b8}'
    + '#afk-gu .pips{display:inline-flex;gap:2px;margin-left:6px;vertical-align:middle}#afk-gu .pips u{width:7px;height:7px;border:1px solid #f5d28a;transform:rotate(45deg);display:inline-block}#afk-gu .pips u.f{background:#f5d28a}'
    + '#afk-gu button{padding:5px 12px;border-radius:8px;font-weight:bold;border:1px solid #fcd34d;background:linear-gradient(#d97706,#92400e);color:#fffbeb;white-space:nowrap}'
    + '#afk-gu button[disabled]{border-color:#3f3a46;background:#1c1a22;color:#57534e}';
  var pips = function (l) { var h = '<span class="pips">'; for (var i = 1; i <= MAX; i++) h += '<u class="' + (i <= l ? 'f' : '') + '"></u>'; return h + '</span>'; };
  var html = function () {
    var p = P(); if (!p || !on()) return '';
    var s = store(p), have = stoneTotal();
    var h = '<div id="afk-gu"><div class="hd">守衛強化</div><div class="sub">「把靈魂石熔進盔甲裡，你的護衛就不會那麼容易倒下。哪一隻頭目的靈魂石都行。」<br>持有靈魂石 <b class="text-amber-200">' + have + '</b> 顆（上鎖的不算；先用數量最多的那一種）。強化對你所有城堡護衛有效，每個角色各自記錄。</div>';
    ABIL.forEach(function (a) {
      var l = s[a.k], c = costOf(l), und = a.k === 'undying', st = und ? stageOf(p) : 1;
      h += '<div class="row"><div><span class="nm">' + (und ? STAGE[st].n : a.n) + '</span><span class="lv">' + l + ' 階' + (und ? '・第 ' + st + ' 段' : '') + '</span>' + pips(l)
        + '<div class="ef">' + (l ? '目前：' + a.d(l) : '尚未強化') + '</div>'
        + (l < MAX ? '<div class="nx">下一階：' + a.d(l + 1) + '（靈魂石 ' + c + ' 顆）</div>' : '<div class="nx">已達最高階</div>') + '</div>'
        + '<button data-gu="' + a.k + '"' + (l < MAX && have >= c ? '' : ' disabled') + '>' + (l < MAX ? '強化' : '已滿') + '</button></div>';
      if (und) {
        var nx = STAGE[st + 1], why = stageWhy(p);
        h += '<div class="row"><div><span class="nm">意志進段</span><span class="lv">' + STAGE.slice(1).map(function (x, i) { return (i + 1 === st ? '<b>' : '') + x.n + '（×' + x.k + '）' + (i + 1 === st ? '</b>' : ''); }).join(' → ') + '</span>'
          + (nx ? '<div class="nx">下一段「' + nx.n + '」：效果 ×' + nx.k + '（' + (l ? '冷卻 ' + undyCdS(l, st + 1) + ' 秒' : '冷卻變成原本的 1／' + nx.k) + '）；需要 ' + nx.cost.map(function (c2) { return nmOf(c2[0]) + ' ×' + c2[1] + '（持有 ' + bagCnt(c2[0]) + '）'; }).join('、') + (nx.star ? (function () { var si = starInfo(P()); return '，並用完星門次數' + (si ? '（' + si.used + '／' + si.cap + '）' : '') + '，或兩項基本能力已達 200' + (starDone(P()) ? '（已達成）' : ''); })() : '') + '</div>'
            + (why ? '<div class="nx" style="color:#fca5a5">' + esc(why) + '</div>' : '') : '<div class="nx">已是最後一段</div>') + '</div>'
          + '<button data-gu-stage="1"' + (nx && !why ? '' : ' disabled') + '>' + (nx ? '進段' : '已滿') + '</button></div>';
      }
    });
    return h + '</div>';
  };
  var render = function (div) {
    if (!div || !on()) return;
    if (!document.getElementById('afk-gu-css')) { var st = document.createElement('style'); st.id = 'afk-gu-css'; st.textContent = CSS; document.head.appendChild(st); }
    var old = div.querySelector('#afk-gu'); if (old) old.remove();
    var box = document.createElement('div'); box.innerHTML = html(); var el = box.firstElementChild; if (!el) return;
    div.appendChild(el);
    el.querySelectorAll('[data-gu-stage]').forEach(function (b) {
      b.addEventListener('click', function (e) { e.stopPropagation(); var r = upStage(); if (!r.ok) sys('<span class="text-red-400">' + esc(r.msg) + '</span>'); render(div); });
    });
    el.querySelectorAll('[data-gu]').forEach(function (b) {
      b.addEventListener('click', function (e) { e.stopPropagation(); var r = upgrade(b.getAttribute('data-gu')); if (!r.ok) sys('<span class="text-red-400">' + esc(r.msg) + '</span>'); render(div); });
    });
  };
  if (typeof W.interactNPC === 'function') {
    var oNpc = W.interactNPC;
    W.interactNPC = function (npcId) {
      var r = oNpc.apply(this, arguments);
      try { if (npcId === NPC) render(document.getElementById('interaction-content')); } catch (e) { console.warn('[AFK-guardup]', e); }
      return r;
    };
  }
  // 佐姆格的 NPC 說明
  try { Object.keys(DB.towns || {}).forEach(function (t) { (DB.towns[t].npcs || []).forEach(function (n) { if (n.id === NPC && String(n.d).indexOf('靈魂石') < 0) n.d += '也收靈魂石，替你強化城堡護衛的生存能力。'; }); }); } catch (e) {}

  W.__afkGuardUp = { ABIL: ABIL, MAX: MAX, costOf: costOf, upgrade: upgrade, store: store, lvOf: lvOf, stoneTotal: stoneTotal, takeStones: takeStones, render: render, undyCd: undyCd, rallySec: rallySec, STAGE: STAGE, HATE: HATE, stageOf: stageOf, undyCdS: undyCdS, upStage: upStage, stageWhy: stageWhy, starDone: starDone, starInfo: starInfo, statsMax: statsMax };
})();

}catch(e){try{console.error("[pack] afk-guardup.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-nosell.js */
/* ============================================================================
 * afk-nosell.js — 系統專屬道具不能賣（玩家 2026-11-03；外掛開關 nosell，預設開；經典模式不套用）
 *
 *   各系統給的專屬道具（聖紋、手環、密奧之卡、聖物、靈魂石、符文石、席琳遺骸、各系統的專屬材料……）
 *   一律不會被自動賣出，也不能手動販賣、全部賣出、一鍵賣出、快速廢品。
 *   判斷集中在 W.__afkUnsellable(item)，所有販賣路徑都問它：
 *     sellItem（物品視窗的「販賣／全部賣出」）、autoSellJunk（自動賣出／一鍵賣出）、_autoSellDecision（自動販賣規則）、
 *     toggleJunk（標成廢品）、_qjCanSelect（快速廢品勾選）；物品視窗裡的販賣鈕改成灰色「不能販賣」。
 *   分類（W.__afkUnsellable.list() 可以看到目前判定成專屬的物品數）：
 *     ‧欄位：聖紋（sigil）、手環（bracelet）、密奧之卡（mio）、聖物（holy）、遠征徽記（engrave）、席琳遺骸（remains）
 *     ‧id 開頭：見 PREFIX（靈魂石、失去光芒的武器、符文石、席琳結晶、夢域／地獄／滅魔／哀石／魔石／解命石、昇華支配、龍印、
 *       祝福賦予卷軸、失去光輝的碎片、次元鑰匙、意志精華、胤魂石、回夢、聖衣碎片、雅典娜祝福、特殊收藏、劇情道具、卡片自選券……）
 *     ‧其他：外掛定義（afk_ 開頭）、沒有售價（p 0）的材料或道具（etc／misc），變身卡除外
 *     ‧原本就標 noSell 的照舊不能賣
 *   不算專屬（11-17 起）：任務道具（questItem、type quest、quest_／afk_q_／afk_aq_ 開頭），可標廢品、可賣。
 *   不算專屬：遺物（另有遺物整理換龍鑽的賣法）、有售價的外掛裝備（反王、闇龍獵人、冒險者套裝……）、地區霸主的戰利品。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window, T = W.AFK_TOGGLES;
  if (T && T.register) T.register({ id: 'nosell', name: '系統專屬道具不能賣', group: '遊戲介面', def: true,
    desc: '聖紋、手環、密奧之卡、聖物、靈魂石、符文石、席琳遺骸和各系統的專屬材料不會被自動賣出，也不能販賣' });
  if (typeof DB === 'undefined' || !DB.items) { console.warn('[AFK-nosell] 找不到 DB，停用'); return; }
  var on = function () { return !T || T.enabled('nosell'); };
  // 回憶蠟燭：點下去會直接進配點重置、打不開物品視窗，標成廢品後就取消不了（玩家 2026-11-04 10:16）→ 不能標成廢品，已標的清掉
  try { if (DB.items.candle) DB.items.candle.noJunk = true; } catch (e) {}
  var clearNoJunk = function () {
    var p = P(); if (!p || !p.inv) return 0; var n = 0;
    p.inv.forEach(function (i) {
      var d = i && DB.items[i.id];
      if (d && d.noJunk && (i.junk || i._ruleJunk)) {
        i.junk = false; i._ruleJunk = false; delete i.junkSince; delete i._autoSellQty; n++;
        try { if (p.junkPrefs && typeof itemSig === 'function') delete p.junkPrefs[itemSig(i)]; } catch (e) {}
      }
    });
    return n;
  };
  W.__afkClearNoJunk = clearNoJunk;
  setInterval(function () { try { clearNoJunk(); } catch (e) {} }, 3000);
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var wrapG = function (name, mk) { if (typeof W[name] !== 'function') return false; var o = W[name]; W[name] = mk(o); try { (0, eval)(name + ' = window.' + name); } catch (e) {} return true; };

  var SLOTS = { sigil: 1, bracelet: 1, mio: 1, holy: 1, engrave: 1, guard: 1 };
  var PREFIX = ['afk_sigil_', 'afk_brace_', 'afk_mio_', 'afk_scarab', 'afk_engrave_', 'afk_soul_', 'afk_dull_', 'afk_rune_', 'afk_runebox_',
    'rem_', 'sherine_crystal', 'afk_dream_', 'afk_hell_', 'afk_contempt_', 'afk_ts_', 'afk_dark_', 'afk_abyss_', 'afk_lament_', 'afk_miasma_',
    'afk_bone_', 'afk_void_', 'afk_fate_', 'afk_asc_', 'afk_dmark_', 'afk_dres_', 'afk_bless_', 'afk_lost_', 'afk_gt_', 'afk_will_', 'afk_yin_',
    'afk_reverie_', 'afk_cloth_', 'afk_athena_', 'afk_cs_', 'afk_q_', 'afk_aq_', 'afk_card_', 'afk_kurt_order', 'afk_kurt_guard', 'afk_star_',
    'afk_cancel_', 'afk_matgift_', 'afk_guard_'];
  // 11-17（Ping）：任務道具可以標成廢品、販賣（任務物品、劇情材料 afk_q_／afk_aq_、quest_ 開頭）
  // 11-22（Ping）：原版的試煉／職業任務道具（打怪掉、拿去 NPC 換東西的）也一樣可以標廢品、賣掉；要再換就再去打
  var QX = { item_ant_fruit: 1, item_ant_branch: 1, item_ant_bark: 1, item_elmore_heart: 1, item_time_orb: 1, item_cyclops_blood: 1,
    item_demon_search: 1, item_demon_spy: 1, item_yeti_heart: 1, item_lost_soul: 1,
    new_item_197: 1, item_elf_whisper: 1, item_chaos_key: 1, item_soulfire_ash: 1, item_wyvern_blood: 1,   // 11-22 13:52：王族搜索狀等再補 5 種
    item_dantes_letter: 1, item_ancient_book: 1, item_sealed_intel: 1, item_spy_report: 1, item_royal_order: 1,
    // 劇情線的道具（冥皇丹特斯、吉爾塔斯、精通任務、哈汀、哈爾巴斯、紅獅）：都能再打到或再做出來
    item_dk_book: 1, item_giltas_seal: 1, item_summonorb_full: 1, item_mastery_proof: 1, afk_hd_mark: 1, afk_hp_scale: 1, afk_hp_heart: 1, afk_hp_seed: 1, afk_kurt_guard: 1 };   // 11-22 13:55：50 級試煉信件也開放（試煉進行中、身上沒有時打怪會再掉）
  var isQuest = function (id, d) { var s = String(id); return !!(d && (d.questItem || QX[s] || d.type === 'quest' || /^(quest_|afk_q_|afk_aq_)/.test(s))); };
  try { Object.keys(QX).forEach(function (id) { var d = DB.items[id]; if (d && typeof d.d === 'string') d.d = d.d.replace(/（無法販售）/g, '').replace(/無法刪除、/g, ''); }); } catch (e) {}
  var openQuest = function () { var n = 0; Object.keys(DB.items).forEach(function (id) { var d = DB.items[id]; if (isQuest(id, d) && (d.noSell || d.noJunk) && !d.doll) { d.noSell = false; d.noJunk = false; d.afkQuestSell = true; n++; } }); return n; };
  openQuest(); W.addEventListener('load', function () { openQuest(); setTimeout(openQuest, 3000); setTimeout(openQuest, 10000); });
  var cache = {};
  var classify = function (id) {
    if (cache[id] !== undefined) return cache[id];
    var d = DB.items[id], s = String(id), r = false;
    if (d) {
      if (d.relic || isQuest(id, d)) r = false;
      else if (d.remains || SLOTS[d.slot] || /^rem_/.test(String(d.slot || ''))) r = true;
      else if (PREFIX.some(function (x) { return s.indexOf(x) === 0; })) r = true;
      else if (/^afk_/.test(s) && !/^afk_pcard_/.test(s) && !d.card && (d.type === 'etc' || d.type === 'misc') && !(Number(d.p) > 0)) r = true;
    }
    cache[id] = r;
    return r;
  };
  var unsellable = function (it) {
    var d = it && DB.items[it.id]; if (!d) return false;
    if (isQuest(it.id, d) && !d.doll) { if (d.noSell || d.noJunk) { d.noSell = false; d.noJunk = false; } return false; }
    if (d.noSell) return true;   // 原本就不能賣的
    if (!on()) return false;
    var p = P(); if (p && p.classicMode) return false;
    return classify(it.id);
  };
  unsellable.classify = classify;
  unsellable.list = function () { return Object.keys(DB.items).filter(classify); };
  W.__afkUnsellable = unsellable;
  var say = function (h) { try { logSys(h); } catch (e) {} };
  var MSG = '<span class="text-amber-300">這是系統給的專屬道具，不能販賣。</span>';
  var clearJunk = function () {
    var p = P(); if (!p || !Array.isArray(p.inv)) return 0; var n = 0;
    p.inv.forEach(function (i) { if (i && (i.junk || i._ruleJunk) && unsellable(i)) { i.junk = false; delete i.junkSince; delete i._autoSellQty; i._ruleJunk = false; n++; } });
    return n;
  };
  W.__afkUnsellable.clearJunk = clearJunk;

  wrapG('sellItem', function (o) { return function (uid) { var p = P(), it = p && (p.inv || []).find(function (x) { return x && x.uid === uid; }); if (it && unsellable(it)) { say(MSG); return; } return o.apply(this, arguments); }; });
  wrapG('autoSellJunk', function (o) { return function () { clearJunk(); return o.apply(this, arguments); }; });
  wrapG('applyAutoSellRules', function (o) { return function () { var r = o.apply(this, arguments); clearJunk(); return r; }; });
  wrapG('_autoSellDecision', function (o) { return function (i) { if (i && unsellable(i)) return { sell: false }; return o.apply(this, arguments); }; });
  wrapG('_qjCanSelect', function (o) { return function (d, i) { if (i && unsellable(i)) return false; return o.apply(this, arguments); }; });
  wrapG('toggleJunk', function (o) {
    return function (uid) {
      var p = P(), it = p && (p.inv || []).find(function (x) { return x && x.uid === uid; });
      if (it && !it.junk && unsellable(it)) { say(MSG); return; }
      return o.apply(this, arguments);
    };
  });
  wrapG('runQuickJunk', function (o) { return function () { var r = o.apply(this, arguments); clearJunk(); return r; }; });
  // 物品視窗：販賣鈕改成「不能販賣」
  wrapG('openModal', function (o) {
    return function (item) {
      var r = o.apply(this, arguments);
      try {
        if (item && unsellable(item)) {
          var m = document.getElementById('item-modal'), bs = m ? m.querySelectorAll('button[onclick^="sellItem("]') : [];
          for (var k = 0; k < bs.length; k++) { var b = bs[k]; if (k > 0) { b.remove(); continue; } b.disabled = true; b.removeAttribute('onclick'); b.classList.add('opacity-50', 'cursor-not-allowed', 'col-span-2'); b.textContent = '不能販賣'; }
        }
      } catch (e) {}
      return r;
    };
  });
  console.log('[AFK-nosell] 已啟用：系統專屬道具不能賣');
})();

}catch(e){try{console.error("[pack] afk-nosell.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-blooddia.js */
/* ============================================================================
 * afk-blooddia.js — 潘朵拉黑市「血龍鑽兌換」分頁（玩家 2026-11-03；外掛開關 blooddia，預設開；經典模式看不到）
 *
 *   龍之鑽石 50 顆 → 血龍鑽 1 顆，沒有每日上限；只能單向兌換。
 *   黑市面板上方多一排分頁：「商品」（原本的黑市）／「血龍鑽兌換」。
 *   兌換頁：輸入要換幾顆（或按 ×1／×10／×100／最多），按「兌換」後再按一次「確定」才扣龍鑽。
 *   血龍鑽：背包道具 afk_blood_dia（不能賣、不能標廢品），玩家說之後給拍賣場用；目前程式裡沒有拍賣場，所以還沒有用途。
 *   API：W.__afkBloodDia = { ID, RATE, max(), exchange(n), have() }
 * ========================================================================== */
(function () {
  'use strict';
  var W = window, T = W.AFK_TOGGLES;
  if (T && T.register) T.register({ id: 'blooddia', name: '血龍鑽兌換（潘朵拉黑市）', group: '遊戲內容', def: true,
    desc: '潘朵拉黑市多一個分頁：龍之鑽石 50 顆換 1 顆血龍鑽，沒有每日上限' });
  if (typeof DB === 'undefined' || !DB.items) return;
  var ID = 'afk_blood_dia', RATE = 50;
  if (!DB.items[ID]) DB.items[ID] = { n: '血龍鑽', type: 'etc', req: 'all', p: 0, gachaWeight: 0, noSell: true, noJunk: true, c: 'text-rose-400',
    img: (DB.items.diamond && DB.items.diamond.img) || 'assets/icons/items/龍之鑽石.png',
    d: '浸過龍血的龍之鑽石。在潘朵拉黑市用龍之鑽石 50 顆換 1 顆。所有角色共用一份，數量顯示在潘朵拉黑市上方。' };
  var on = function () { return !T || T.enabled('blooddia'); };
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var act = function () { var p = P(); return on() && !!p && !p.classicMode; };
  var esc = function (x) { return String(x == null ? '' : x).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var fmt = function (n) { return Number(n || 0).toLocaleString(); };
  var dia = function () { try { return Math.max(0, Math.floor(Number(W.pandoraGetSharedDiamonds()) || 0)); } catch (e) { return 0; } };
  var have = function () { var p = P(); return p ? (p.inv || []).filter(function (i) { return i && i.id === ID; }).reduce(function (n, i) { return n + (Number(i.cnt) || 1); }, 0) : 0; };
  var max = function () { return Math.floor(dia() / RATE); };
  var exchange = function (n) {
    n = Math.floor(Number(n));
    if (!act()) return { ok: false, msg: '目前不能兌換。' };
    if (!(n > 0)) return { ok: false, msg: '請輸入要換幾顆。' };
    var cost = n * RATE;
    if (dia() < cost) return { ok: false, msg: '龍之鑽石不夠：換 ' + fmt(n) + ' 顆要 ' + fmt(cost) + ' 顆，你有 ' + fmt(dia()) + ' 顆。' };
    var r = null; try { r = W.pandoraAdjustSharedDiamonds(-cost) || {}; } catch (e) { r = {}; }
    if (!r.ok) return { ok: false, msg: '龍之鑽石帳戶暫時無法寫入，沒有兌換。' };
    gainItem(ID, n, true, true);
    try { logSys('<span class="text-rose-300 font-bold">用龍之鑽石 ' + fmt(cost) + ' 顆換到血龍鑽 ' + fmt(n) + ' 顆。</span>'); } catch (e) {}
    try { if (typeof renderTabs === 'function') renderTabs(); if (typeof updateUI === 'function') updateUI(); if (typeof saveGame === 'function') saveGame(); } catch (e) {}
    return { ok: true, n: n, cost: cost };
  };
  W.__afkBloodDia = { ID: ID, RATE: RATE, max: max, exchange: exchange, have: have, ui: null };

  // ── 黑市分頁 ──
  var ui = { page: 'market', amt: 1, ask: false, msg: '', err: '' }; W.__afkBloodDia.ui = ui;
  var css = function () {
    if (document.getElementById('afk-blooddia-css')) return;
    var s = document.createElement('style'); s.id = 'afk-blooddia-css';
    s.textContent = '.afk-bd-tabs{display:flex;gap:6px;justify-content:center;margin:4px 0 6px;flex-shrink:0}'
      + '.afk-bd-tabs button{padding:6px 14px;border-radius:6px;border:1px solid #6b21a8;background:#1e1b2e;color:#d8b4fe;font-weight:700;font-size:14px}'
      + '.afk-bd-tabs button[aria-pressed="true"]{background:#7e22ce;color:#fff;border-color:#c084fc}'
      + '.afk-bd{padding:10px;color:#e2e8f0;font-size:14px;max-width:560px;margin:0 auto;width:100%}'
      + '.afk-bd .row{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin:8px 0}'
      + '.afk-bd input{width:120px;background:#0f172a;color:#fde68a;border:1px solid #475569;border-radius:6px;padding:6px 8px;font-size:15px}'
      + '.afk-bd button{padding:6px 12px;border-radius:6px;border:1px solid #9f1239;background:#4c0519;color:#fecdd3;font-weight:700;font-size:13px}'
      + '.afk-bd button.go{background:#be123c;color:#fff;border-color:#fb7185}.afk-bd button[disabled]{opacity:.45;cursor:not-allowed}'
      + '.afk-bd .err{color:#fca5a5;min-height:1.2em}.afk-bd .ok{color:#86efac;min-height:1.2em}.afk-bd .sm{color:#94a3b8;font-size:12.5px}';
    document.head.appendChild(s);
  };
  var amount = function () { var n = Math.floor(Number(ui.amt)); return n > 0 ? n : 0; };
  var pageHtml = function () {
    var n = amount(), cost = n * RATE, mx = max(), ok = n > 0 && n <= mx;
    var h = '<div class="afk-bd" id="afk-bd-page">'
      + '<div class="font-bold text-rose-300" style="font-size:16px">血龍鑽兌換</div>'
      + '<div class="sm">龍之鑽石 ' + RATE + ' 顆換 1 顆血龍鑽，沒有每日上限；換了不能換回。</div>'
      + '<div class="row">龍之鑽石 <b class="text-yellow-300">' + fmt(dia()) + '</b>　血龍鑽 <b class="text-rose-300" id="afk-bd-have">' + fmt(have()) + '</b>　最多可換 <b>' + fmt(mx) + '</b> 顆</div>'
      + '<div class="row"><label>換 <input id="afk-bd-amt" type="number" min="1" step="1" inputmode="numeric" aria-label="要換幾顆血龍鑽" value="' + esc(ui.amt) + '"> 顆</label>'
      + [1, 10, 100].map(function (k) { return '<button type="button" data-bd="set:' + k + '">×' + k + '</button>'; }).join('')
      + '<button type="button" data-bd="set:max"' + (mx > 0 ? '' : ' disabled') + '>最多</button></div>'
      + '<div class="row">需要龍之鑽石 <b class="' + (ok || !n ? 'text-yellow-300' : 'text-red-400') + '" id="afk-bd-cost">' + fmt(cost) + '</b></div>';
    if (ui.ask && ok) h += '<div class="row"><span class="text-amber-200">確定用龍之鑽石 ' + fmt(cost) + ' 顆換血龍鑽 ' + fmt(n) + ' 顆？</span>'
      + '<button type="button" class="go" data-bd="yes">確定</button><button type="button" data-bd="no">取消</button></div>';
    else h += '<div class="row"><button type="button" class="go" data-bd="ask"' + (ok ? '' : ' disabled') + '>兌換</button></div>';
    h += '<div class="err">' + esc(ui.err) + '</div><div class="ok">' + esc(ui.msg) + '</div></div>';
    return h;
  };
  var lastDiv = null;
  var decorate = function (div) {
    if (!div || !act()) return;
    var panel = div.querySelector('.pandora-market-panel'); if (!panel) return;
    css(); lastDiv = div;
    var title = panel.querySelector('.pandora-market-title');
    var tabs = document.createElement('div'); tabs.className = 'afk-bd-tabs'; tabs.setAttribute('role', 'tablist');
    // 其他外掛的分頁（afk-trade 寄賣攤）：W.__afkMarketTabs = [{ id, label, show(), render(box) }]
    var extra = (W.__afkMarketTabs || []).filter(function (x) { try { return !x.show || x.show(); } catch (e) { return false; } });
    if (ui.page !== 'market' && ui.page !== 'blood' && !extra.some(function (x) { return x.id === ui.page; })) ui.page = 'market';
    tabs.innerHTML = '<button type="button" role="tab" data-bdtab="market" aria-pressed="' + (ui.page === 'market') + '">商品</button>'
      + '<button type="button" role="tab" data-bdtab="blood" aria-pressed="' + (ui.page === 'blood') + '">血龍鑽兌換</button>'
      + extra.map(function (x) { return '<button type="button" role="tab" data-bdtab="' + esc(x.id) + '" aria-pressed="' + (ui.page === x.id) + '">' + esc(x.label) + '</button>'; }).join('');
    if (title && title.nextSibling) panel.insertBefore(tabs, title.nextSibling); else panel.insertBefore(tabs, panel.firstChild);
    if (ui.page === 'blood') {
      Array.prototype.forEach.call(panel.children, function (c) { if (c !== title && c !== tabs) c.style.display = 'none'; });
      var box = document.createElement('div'); box.innerHTML = pageHtml(); panel.appendChild(box.firstChild);
    } else if (ui.page !== 'market') {
      Array.prototype.forEach.call(panel.children, function (c) { if (c !== title && c !== tabs) c.style.display = 'none'; });
      var xb = document.createElement('div'); xb.style.cssText = 'display:flex;flex-direction:column;min-height:0;flex:1;overflow:auto'; panel.appendChild(xb);
      var tab = extra.filter(function (x) { return x.id === ui.page; })[0];
      try { tab.render(xb); } catch (e) { xb.textContent = '分頁載入失敗：' + e.message; console.warn('[AFK-blooddia] 分頁', e); }
      tabs.onclick = function (ev) { var b = ev.target.closest('[data-bdtab]'); if (!b) return; ui.page = b.getAttribute('data-bdtab'); ui.ask = false; ui.err = ''; ui.msg = ''; rerender(); };
      return;
    }
    tabs.onclick = function (ev) { var b = ev.target.closest('[data-bdtab]'); if (!b) return; ui.page = b.getAttribute('data-bdtab'); ui.ask = false; ui.err = ''; ui.msg = ''; rerender(); };
    var pg = panel.querySelector('#afk-bd-page'); if (!pg) return;
    pg.addEventListener('input', function (ev) {
      if (ev.target.id !== 'afk-bd-amt') return;
      ui.amt = ev.target.value; ui.ask = false; ui.err = ''; ui.msg = '';
      var n = amount(), c = pg.querySelector('#afk-bd-cost'), go = pg.querySelector('[data-bd="ask"]');
      if (c) { c.textContent = fmt(n * RATE); c.className = (n > 0 && n <= max()) || !n ? 'text-yellow-300' : 'text-red-400'; }
      if (go) go.disabled = !(n > 0 && n <= max());
    });
    pg.addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-bd]'); if (!b || b.disabled) return;
      var a = b.getAttribute('data-bd'); ui.err = ''; ui.msg = '';
      if (a.indexOf('set:') === 0) { var v = a.slice(4); ui.amt = v === 'max' ? max() : Number(v); ui.ask = false; }
      else if (a === 'ask') ui.ask = true;
      else if (a === 'no') ui.ask = false;
      else if (a === 'yes') { var r = exchange(amount()); ui.ask = false; if (r.ok) ui.msg = '換到血龍鑽 ' + fmt(r.n) + ' 顆。'; else ui.err = r.msg; }
      rerender();
    });
  };
  var rerender = W.__afkBloodDia.rerender = function () { try { if (lastDiv && typeof W.pandoraRenderMarket === 'function') W.pandoraRenderMarket(lastDiv); } catch (e) { console.warn('[AFK-blooddia]', e); } };
  if (typeof W.pandoraRenderMarket === 'function') {
    var oR = W.pandoraRenderMarket;
    W.pandoraRenderMarket = function (div) { var r = oR.apply(this, arguments); try { decorate(div); } catch (e) { console.warn('[AFK-blooddia] 黑市分頁', e); } return r; };
    try { (0, eval)('pandoraRenderMarket = window.pandoraRenderMarket'); } catch (e) {}
  } else console.warn('[AFK-blooddia] 找不到潘朵拉黑市面板，兌換分頁停用');
  console.log('[AFK-blooddia] 已啟用：潘朵拉黑市血龍鑽兌換');
})();

/* ============================================================================
 * 帳號貨幣跟著「讀回舊存檔」倒回（Ping 11-23 16:45～17:00 定案）
 *   ‧每個角色的存檔記兩組累計數字：p.afkAcctNet＝這個角色讓帳號的龍之鑽石(d)、血龍鑽(b) 淨增加多少；
 *     p.afkGamNet＝其中屬於遊戲廳（撲克、21 點、天九、百家樂、拉霸…）輸贏的部分。
 *   ‧讀回同一個角色的舊存檔、女神挑戰「回到挑戰前」：(現在 − 舊存檔) 的非賭博淨額從帳號倒回（賺的扣回、花的退還）。
 *     賭博輸贏不倒回。餘額不夠扣 → 扣到 0，不夠的記欠款，之後賺到的先還。
 *   ‧已結算的賭局不能再結算：每一局（龍鑽、血龍鑽的）有編號，結算過的編號記在瀏覽器（afk_gam_done_v1）。
 *   ‧上線前的舊存檔沒有這些數字 → 當成 0（從上線那一刻起算）。完整備份還原、換裝置匯入不套用。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window, DKEY = 'afk_acct_debt_v1', GKEY = 'afk_gam_done_v1', SALT = 'adb:6f1:';
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var fnv = function (s) { var h = 0x811c9dc5; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = (h + ((h << 1) + (h << 4) + (h << 7) + (h << 8) + (h << 24))) >>> 0; } return h.toString(36); };
  var num = function (v) { v = Math.floor(Number(v) || 0); return isFinite(v) ? v : 0; };
  var pair = function (p, k) { var o = p && p[k]; if (!o || typeof o !== 'object') { o = { d: 0, b: 0 }; if (p) p[k] = o; } o.d = num(o.d); o.b = num(o.b); return o; };
  var peek = function (p, k) { var o = p && p[k]; return { d: num(o && o.d), b: num(o && o.b) }; };
  // ── 欠款：只增不減的四個累計（欠下的、還掉的）；瀏覽器與每個角色存檔各記一份，取大的 ──
  var dz = function (o) { o = o || {}; return { bi: Math.max(0, num(o.bi)), bp: Math.max(0, num(o.bp)), di: Math.max(0, num(o.di)), dp: Math.max(0, num(o.dp)) }; };
  var dsig = function (o) { return fnv(SALT + [o.bi, o.bp, o.di, o.dp].join('|')); };
  var dRead = function () { var o = null; try { o = JSON.parse(localStorage.getItem(DKEY) || 'null'); } catch (e) {} if (!o || o.k !== dsig(dz(o))) o = null; return dz(o); };
  var dWrite = function (o) { o = dz(o); o.bp = Math.min(o.bp, o.bi); o.dp = Math.min(o.dp, o.di); var w = { bi: o.bi, bp: o.bp, di: o.di, dp: o.dp }; w.k = dsig(w); try { localStorage.setItem(DKEY, JSON.stringify(w)); } catch (e) {} return o; };
  var dMerge = function (p) { if (!p) return dRead(); var a = dRead(), s = dz(p.afkDebt), m = { bi: Math.max(a.bi, s.bi), bp: Math.max(a.bp, s.bp), di: Math.max(a.di, s.di), dp: Math.max(a.dp, s.dp) }; m = dWrite(m); if (m.bi || m.di) p.afkDebt = { bi: m.bi, bp: m.bp, di: m.di, dp: m.dp }; return m; };
  var sys = function (h) { try { if (typeof logSys === 'function') logSys(h); } catch (e) {} };
  // ── 龍之鑽石：包住加減，記到目前角色 ──
  var oAdj = W.pandoraAdjustSharedDiamonds, adjSum = 0, inRepay = false;
  var diaNow = function () { try { return Math.floor(Number(W.pandoraGetSharedDiamonds()) || 0); } catch (e) { return 0; } };
  var repayDia = function (gain) {
    if (inRepay || !(gain > 0) || typeof oAdj !== 'function') return;
    var m = dRead(), owe = m.di - m.dp; if (!(owe > 0)) return;
    var pay = Math.min(owe, gain, diaNow()); if (!(pay > 0)) return;
    inRepay = true; try { var r = oAdj.call(W, -pay); if (r && r.ok) { m.dp += pay; dWrite(m); var p = P(); if (p) p.afkDebt = { bi: m.bi, bp: m.bp, di: m.di, dp: m.dp }; sys('<span class="text-amber-300">償還讀回舊進度的欠款：龍之鑽石 ' + pay.toLocaleString() + ' 顆' + (m.di - m.dp > 0 ? '（還欠 ' + (m.di - m.dp).toLocaleString() + '）' : '（已還清）') + '。</span>'); } } finally { inRepay = false; }
  };
  if (typeof oAdj === 'function') {
    W.pandoraAdjustSharedDiamonds = function (delta) {
      var r = oAdj.apply(this, arguments);
      try { var n = Math.trunc(Number(delta) || 0), p = P(); if (r && r.ok && n && !inRepay) { adjSum += n; if (p && !p.classicMode) pair(p, 'afkAcctNet').d += n; if (n > 0) repayDia(n); } } catch (e) {}
      return r;
    };
  }
  // 不經過上面那個函式、直接改龍鑽的流程：量前後差
  var measure = function (name) {
    var o = W[name]; if (typeof o !== 'function') return;
    W[name] = function () {
      var b0 = diaNow(), a0 = adjSum, r = o.apply(this, arguments);
      try { var extra = (diaNow() - b0) - (adjSum - a0), p = P(); if (extra && p && !p.classicMode) { pair(p, 'afkAcctNet').d += extra; if (extra > 0) repayDia(extra); } } catch (e) {}
      return r;
    };
    try { (0, eval)(name + ' = window.' + name); } catch (e) {}
  };
  measure('performWanderingBuyerTrade'); measure('buyPandoraItem');
  // ── 賭局編號 ──
  var gRead = function () { try { var a = JSON.parse(localStorage.getItem(GKEY) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } };
  var gam = {
    id: function () { return 'g' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); },
    isDone: function (id) { return !!id && gRead().indexOf(String(id)) >= 0; },
    done: function (id) { if (!id) return; var a = gRead(); id = String(id); if (a.indexOf(id) < 0) { a.push(id); try { localStorage.setItem(GKEY, JSON.stringify(a.slice(-800))); } catch (e) {} } },
    // 遊戲廳的扣款／入帳：cur＝'dia'｜'blood'，n 可正可負
    move: function (cur, n, p) { p = p || P(); if (!p || p.classicMode) return; var k = cur === 'dia' ? 'd' : cur === 'blood' ? 'b' : ''; if (k) pair(p, 'afkGamNet')[k] += num(n); }
  };
  W.__afkGam = gam;
  // ── 讀回舊存檔 ──
  var nonGam = function (p) { var n = peek(p, 'afkAcctNet'), g = peek(p, 'afkGamNet'); return { d: n.d - g.d, b: n.b - g.b }; };
  W.__afkAcctNet = {
    // 血龍鑽鏡像同步時叫：delta＝這個角色讓帳號變動的量；a＝血龍鑽帳戶（可直接改 a.b 還欠款）
    onBlood: function (p, delta, a) {
      if (!p || !delta) return;
      pair(p, 'afkAcctNet').b += num(delta);
      if (delta > 0) { var m = dRead(), owe = m.bi - m.bp; if (owe > 0) { var pay = Math.min(owe, delta, a.b); if (pay > 0) { a.b -= pay; m.bp += pay; dWrite(m); p.afkDebt = { bi: m.bi, bp: m.bp, di: m.di, dp: m.dp }; sys('<span class="text-amber-300">償還讀回舊進度的欠款：血龍鑽 ' + pay.toLocaleString() + ' 顆' + (m.bi - m.bp > 0 ? '（還欠 ' + (m.bi - m.bp).toLocaleString() + '）' : '（已還清）') + '。</span>'); } } }
    },
    debt: function () { var m = dRead(); return { d: m.di - m.dp, b: m.bi - m.bp }; },
    mergeDebt: dMerge,
    // cur＝現在這個位置的角色、old＝要讀回的舊存檔角色；回傳實際調整
    onReload: function (cur, old) {
      var out = { d: 0, b: 0, owe: { d: 0, b: 0 } };
      try {
        if (!cur || !old || cur.classicMode) return out;
        var c = nonGam(cur), o = nonGam(old), nb = c.b - o.b, nd = c.d - o.d, m = dRead();
        var BA = W.__afkBloodAcct;
        if (nb && BA && BA.adjust) {
          if (nb > 0) { var tb = -BA.adjust(-nb); out.b = -tb; if (nb - tb > 0) { m.bi += nb - tb; out.owe.b = nb - tb; } }
          else { var back = -nb, oweB = m.bi - m.bp, payB = Math.min(oweB, back); if (payB > 0) { m.bp += payB; back -= payB; } if (back > 0) out.b = BA.adjust(back); }
        }
        if (nd && typeof oAdj === 'function') {
          inRepay = true;
          try {
            if (nd > 0) { var td = Math.min(nd, diaNow()); if (td > 0) { var r1 = oAdj.call(W, -td); if (!(r1 && r1.ok)) td = 0; } out.d = -td; if (nd - td > 0) { m.di += nd - td; out.owe.d = nd - td; } }
            else { var backD = -nd, oweD = m.di - m.dp, payD = Math.min(oweD, backD); if (payD > 0) { m.dp += payD; backD -= payD; } if (backD > 0) { var r2 = oAdj.call(W, backD); if (r2 && r2.ok) out.d = backD; } }
          } finally { inRepay = false; }
        }
        dWrite(m);
        if (out.d || out.b || out.owe.d || out.owe.b) try { sessionStorage.setItem('afk_acct_reload_note', JSON.stringify(out)); } catch (e) {}
      } catch (e) { console.warn('[AFK-acctnet] onReload', e); }
      return out;
    }
  };
  // 進角色：欠款紀錄跟存檔對一次；剛讀回舊進度的話說明帳號貨幣怎麼調整
  if (typeof W.loadGame === 'function') {
    var oL = W.loadGame;
    W.loadGame = function () {
      var r = oL.apply(this, arguments);
      try {
        var p = P(); if (p && !p.classicMode) { dMerge(p); pair(p, 'afkAcctNet'); pair(p, 'afkGamNet'); }
        var nt = sessionStorage.getItem('afk_acct_reload_note');
        if (nt && p) {
          sessionStorage.removeItem('afk_acct_reload_note'); var o = JSON.parse(nt), f = function (n) { return (n > 0 ? '+' : '−') + Math.abs(n).toLocaleString(); }, parts = [];
          if (o.b) parts.push('血龍鑽 ' + f(o.b)); if (o.d) parts.push('龍之鑽石 ' + f(o.d));
          var ow = []; if (o.owe && o.owe.b) ow.push('血龍鑽 ' + o.owe.b.toLocaleString()); if (o.owe && o.owe.d) ow.push('龍之鑽石 ' + o.owe.d.toLocaleString());
          setTimeout(function () { sys('<span class="text-amber-300 font-bold">讀回舊進度：這段期間賺的、花的帳號貨幣一起倒回' + (parts.length ? '（' + parts.join('、') + '）' : '') + (ow.length ? '；餘額不夠的部分記成欠款（' + ow.join('、') + '），之後賺到的會先還。' : '。') + '</span>'); }, 3000);
        }
      } catch (e) {}
      return r;
    };
    Object.keys(oL).forEach(function (k) { if (!(k in W.loadGame)) W.loadGame[k] = oL[k]; });
    try { (0, eval)('loadGame = window.loadGame'); } catch (e) {}
  }
})();

/* ============================================================================
 * 血龍鑽改成帳號共用貨幣（Ping 11-23 15:24）
 *   ‧所有角色共用一份數字（存瀏覽器 afk_blood_acct_v1，加簽章），跟龍之鑽石一樣。
 *   ‧搬家：每個角色第一次讀進來時，背包裡的血龍鑽加進共用帳戶（同一個存檔位＋角色名只搬一次，讀舊存檔不會重複加）；
 *          倉庫裡的血龍鑽在第一次啟動時整批搬進去、從倉庫拿掉。
 *   ‧做法（不改各系統的扣款程式）：背包裡留一疊「鏡像」，數量永遠等於共用帳戶；
 *     各系統照舊從背包扣、用 gainItem 給，鏡像的增減會同步寫回共用帳戶（每 0.5 秒、存檔前、換角色前都會同步）。
 *     鏡像不顯示在背包，黑市上方跟龍之鑽石一起顯示數量。經典模式不受影響。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window, ID = 'afk_blood_dia', KEY = 'afk_blood_acct_v1', SALT = 'bda:4k2:';
  if (typeof DB === 'undefined' || !DB.items || !DB.items[ID]) return;
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var ok = function (p) { return !!p && !p.classicMode; };
  var fnv = function (s) { var h = 0x811c9dc5; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = (h + ((h << 1) + (h << 4) + (h << 7) + (h << 8) + (h << 24))) >>> 0; } return h.toString(36); };
  var sig = function (a) { return fnv(SALT + a.b + '|' + (a.wh ? 1 : 0) + '|' + Object.keys(a.mig || {}).sort().join(',')); };
  var read = function () { var a = null; try { a = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {} if (!a || typeof a !== 'object') a = { b: 0, wh: 0, mig: {} }; a.b = Math.max(0, Math.floor(Number(a.b) || 0)); if (!a.mig || typeof a.mig !== 'object') a.mig = {}; a.bad = !!a.k && a.k !== sig(a); return a; };
  var write = function (a) { var o = { b: Math.max(0, Math.floor(a.b)), wh: a.wh ? (Number(a.wh) >= 2 ? 2 : 1) : 0, mig: a.mig || {} }; o.k = sig(o); try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) {} };
  var invCount = function (p) { return (p.inv || []).reduce(function (n, i) { return n + (i && i.id === ID ? (Number(i.cnt) || 1) : 0); }, 0); };
  var setInv = function (p, n) {
    var keep = null; p.inv = (p.inv || []).filter(function (i) { if (!i || i.id !== ID) return true; if (!keep) { keep = i; return true; } return false; });
    if (n <= 0) { if (keep) p.inv.splice(p.inv.indexOf(keep), 1); return; }
    if (!keep) { keep = { id: ID, cnt: n, uid: 'bd' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6) }; p.inv.push(keep); }
    keep.cnt = n; delete keep.lock; delete keep.junk;
  };
  var slotKey = function (p) { var s = ''; try { s = String(currentSlot); } catch (e) {} return s + ':' + String(p.name || ''); };
  var idKey = function (p) { try { var IC = W.LineageIntegrityCore; if (IC) { var q = Object.assign({}, p); q.enSeed = IC.seed(p); var v = IC.identity(q); if (v) return 'id:' + (W.LineageIdentityDigest ? W.LineageIdentityDigest(String(v)).slice(0, 16) : fnv(String(v))); } } catch (e) {} return ''; };
  var MIG_END = Date.UTC(2026, 11, 22, 16, 0);   // 搬家截止：2026-12-23 00:00（台灣時間）；之後才第一次讀進來的舊存檔，背包裡的血龍鑽不再搬
  var curP = null, last = 0, busy = false, movedIn = 0, loading = false, loadGain = 0;
  var migrateWh = function (a) {
    // 11-24：改版後又被存進倉庫的（當時存進去會從帳號扣掉）再搬回帳號一次（wh2）
    if (Number(a.wh) >= 2) return;
    try {
      if (typeof loadWarehouse !== 'function' || typeof saveWarehouse !== 'function') return;
      var w = loadWarehouse(); if (typeof _whLoadOk !== 'undefined' && !_whLoadOk) return;   // 倉庫讀不到就先不搬（下次再試）
      var n = 0; w.items = (w.items || []).filter(function (it) { if (it && it.id === ID) { n += Number(it.cnt) || 1; return false; } return true; });
      if (n > 0) saveWarehouse(w);
      a.b += n; a.wh = 2; movedIn += n;
      if (n > 0) try { logSys('<span class="text-rose-300">倉庫裡的血龍鑽 ' + n.toLocaleString() + ' 顆已搬進帳號共用（所有角色共用）。</span>'); } catch (e) {}
    } catch (e) { console.warn('[AFK-blooddia] 倉庫搬家', e); }
  };
  // ── 12-01 修正：離線「比例結算」（12-01 15:24～20:49）把整個血龍鑽帳戶當成新撿到的，再乘上倍率加回去，帳戶暴增 ──
  //   還原依據：第一次出錯的那筆離線紀錄。那一次「多出來的血龍鑽」＝出錯前帳戶 × 倍率（倍率＝結算時間 ÷ 10 分鐘），
  //   所以 出錯前帳戶＝那筆紀錄的血龍鑽 ÷ 倍率（例：多出 10,631,808、倍率 144 → 原本 73,832）。
  //   有比例結算紀錄、而且紀錄裡多了血龍鑽（打怪不會掉血龍鑽，多出來的一定是這個錯）就還原；找不到依據就不動。這台裝置只做一次。
  // 12-01 23:30 Ping：賭場（撲克、遊戲廳）出貨的龍鑽、血龍鑽是正常大額，不擋（看呼叫來源）
  var casino = function () { var lim = Error.stackTraceLimit; try { Error.stackTraceLimit = 80; return /afk-poker|afk-gamehall|arcade-(runtime|core|ui|entry)/.test(String(new Error().stack || '')); } catch (e) { return false; } finally { Error.stackTraceLimit = lim; } };   // 中間包了很多層 gainItem，堆疊要看深一點
  W.__afkFromCasino = casino;
  var FIX = 'afk_blood_fix1201b', BUG0 = Date.UTC(2026, 11, 1, 7, 24), CRAZY = 1e12, FIX_MIN = 1e9;
  var repair = function (a) {
    try {
      if (localStorage.getItem(FIX)) return;
      var best = null;
      for (var s = 1; s <= 40; s++) {
        var hs = []; try { hs = JSON.parse(localStorage.getItem('afk_hist_' + s) || '[]'); } catch (e) {}
        if (!Array.isArray(hs)) continue;
        hs.forEach(function (r) {
          if (!r || r.fastWhy !== 'scaled' || !(Number(r.loginTs) >= BUG0) || !(Number(r.settledMs) > 600000)) return;
          var it = (r.items || []).find(function (x) { return x && x.id === ID; }), c = it ? Number(it.cnt) || 0 : 0;
          if (c > 0 && (!best || Number(r.loginTs) < best.at)) best = { at: Number(r.loginTs), c: c, ratio: Number(r.settledMs) / 600000, slot: s };
        });
      }
      if (!best) return;
      var to = Math.round(best.c / best.ratio), from = a.b;
      if (!(to >= 0) || to > FIX_MIN || !(from > to * 2)) return;   // 帳戶比算出來的原本數量多一倍以上才動（一次出錯至少多幾十倍）
      localStorage.setItem(FIX, JSON.stringify({ at: Date.now(), from: String(from), to: to, ref: best }));
      a.b = to; write(a);
      setTimeout(function () { try { logSys('<span class="text-rose-300 font-bold">血龍鑽數量修正：今天下午離線結算的錯誤讓血龍鑽暴增，已依 ' + new Date(best.at).toLocaleTimeString() + ' 那筆離線紀錄算回出錯前的 ' + to.toLocaleString() + ' 顆。</span>'); } catch (e) {} }, 1500);
    } catch (e) { console.warn('[AFK-blooddia] 修正', e); }
  };
  var sync = W.__afkBloodSync = function () {
    if (busy || (W.__afkBloodAcct && W.__afkBloodAcct.pause)) return; var p = P(); if (!ok(p)) { curP = null; return; }
    busy = true;
    try {
      var a = read();
      if (curP !== p) {   // 剛讀檔／換角色
        repair(a);
        migrateWh(a);
        var k = slotKey(p), ik = idKey(p), lg = loadGain; loadGain = 0;
        // 11-23：搬家改認角色本身（原本認存檔位＋角色名 → 同一份舊匯出檔匯到別的位置會再搬一次）
        if (!a.mig[k] && !(ik && a.mig[ik]) && !p.afkBloodMig && Date.now() < MIG_END) { var n = Math.max(0, invCount(p) - lg); a.b += n; movedIn += n; if (n > 0) try { logSys('<span class="text-rose-300">背包裡的血龍鑽 ' + n.toLocaleString() + ' 顆已搬進帳號共用（所有角色共用）。</span>'); } catch (e) {} }
        a.mig[k] = 1; if (ik) a.mig[ik] = 1; p.afkBloodMig = 1;
        a.b += lg;   // 讀檔過程中拿到的血龍鑽（原本會被鏡像蓋掉）
        if (lg) try { if (W.__afkAcctNet) W.__afkAcctNet.onBlood(p, lg, a); } catch (e) {}
        write(a); setInv(p, a.b); last = a.b; curP = p; return;
      }
      var c = invCount(p);
      // 12-01 防護：一次增加超過 500 萬顆、而且超過原本的 10 倍 → 視為程式錯誤，不入帳（記一筆、提示玩家）；帳戶也永遠不超過 1 兆
      if ((c - last > Math.max(5e6, a.b * 10) && !casino()) || a.b + (c - last) > CRAZY) {
        try { console.warn('[AFK-blooddia] 擋下異常增加', c - last); logSys('<span class="text-red-400">血龍鑽一次增加 ' + (c - last).toLocaleString() + ' 顆，數量不合理，已擋下沒有入帳（請回報）。</span>'); } catch (e) {}
        try { var lg2 = JSON.parse(localStorage.getItem('afk_blood_block') || '[]'); lg2.push([Date.now(), String(c - last), a.b]); localStorage.setItem('afk_blood_block', JSON.stringify(lg2.slice(-20))); } catch (e) {}
        setInv(p, a.b); last = a.b; return;
      }
      if (c !== last) { a.b = Math.max(0, a.b + (c - last)); try { if (W.__afkAcctNet) W.__afkAcctNet.onBlood(p, c - last, a); } catch (e) {} write(a); }
      if (invCount(p) !== a.b) setInv(p, a.b);
      last = a.b;
    } finally { busy = false; }
  };
  W.__afkBloodAcct = { adjust: function (n) { var a = read(), t = Math.max(0, a.b + Math.floor(Number(n) || 0)), ap = t - a.b; a.b = t; write(a); return ap; }, get: function () { return read().b; }, sync: sync, read: read, moved: function () { return movedIn; } };
  // 存檔前、換角色前先同步
  if (typeof W.saveGame === 'function') { var oS = W.saveGame; W.saveGame = function () { try { sync(); } catch (e) {} return oS.apply(this, arguments); }; }
  if (typeof W.loadGame === 'function') { var oL = W.loadGame; W.loadGame = function () { try { sync(); } catch (e) {} curP = null; loading = true; loadGain = 0; var r; try { r = oL.apply(this, arguments); } finally { loading = false; } try { sync(); } catch (e) {} return r; }; Object.keys(oL).forEach(function (k) { if (!(k in W.loadGame)) W.loadGame[k] = oL[k]; }); }
  if (typeof W.gainItem === 'function') { var oG = W.gainItem; W.gainItem = function (id, n) { var r = oG.apply(this, arguments); if (id === ID) { if (loading && curP === null) { if (r) loadGain += Math.max(1, Math.floor(Number(n) || 1)); } else try { sync(); } catch (e) {} } return r; }; }
  setInterval(function () { try { sync(); } catch (e) {} }, 500);
  // 12-01 防護：龍之鑽石一次增加超過 5,000 萬、而且超過原本的 10 倍 → 視為程式錯誤，不入帳
  (function guardDia(n) {
    var o = W.pandoraAdjustSharedDiamonds;
    if (typeof o !== 'function') { if (n < 240) setTimeout(function () { guardDia(n + 1); }, 250); return; }   // 黑市程式比這支晚載入：等它出現再掛
    if (o.__afkDiaGuard) return;
    var f = function (delta) {
      var d = Number(delta) || 0, cur = 0; try { cur = Number(W.pandoraGetSharedDiamonds()) || 0; } catch (e) {}
      if (d > Math.max(5e7, cur * 10) && !(W.__afkFromCasino && W.__afkFromCasino())) {
        try { console.warn('[AFK-blooddia] 擋下異常的龍之鑽石增加', d); logSys('<span class="text-red-400">龍之鑽石一次增加 ' + d.toLocaleString() + ' 顆，數量不合理，已擋下沒有入帳（請回報）。</span>'); } catch (e) {}
        try { var lg = JSON.parse(localStorage.getItem('afk_dia_block') || '[]'); lg.push([Date.now(), String(d), cur]); localStorage.setItem('afk_dia_block', JSON.stringify(lg.slice(-20))); } catch (e) {}
        return { ok: false, error: '數量不合理，已擋下。' };
      }
      return o.apply(this, arguments);
    };
    f.__afkDiaGuard = true; W.__afkDiaGuardOn = Date.now(); Object.keys(o).forEach(function (k) { if (!(k in f)) f[k] = o[k]; });
    W.pandoraAdjustSharedDiamonds = f; try { (0, eval)('pandoraAdjustSharedDiamonds = window.pandoraAdjustSharedDiamonds'); } catch (e) {}
  })(0);
  try { W.addEventListener('storage', function (e) { if (e && e.key === KEY) try { sync(); } catch (x) {} }); } catch (e) {}
  // 背包不顯示鏡像：主背包以外，倉庫、商店（賣）、各 NPC 的背包清單也一起藏（11-24 Ping：倉庫還看得到、還能存）
  var hideIn = function (name) {
    var o = W[name]; if (typeof o !== 'function' || o.__afkBloodHide) return;
    var f = function () {
      var p = P(); if (!ok(p) || !(p.inv || []).some(function (i) { return i && i.id === ID; })) return o.apply(this, arguments);
      var isB = function (i) { return i && i.id === ID; }, bloods = p.inv.filter(isB);
      p.inv = p.inv.filter(function (i) { return !isB(i); });
      try { return o.apply(this, arguments); } finally { p.inv = p.inv.filter(function (i) { return !isB(i); }).concat(bloods); }
    };
    f.__afkBloodHide = true; Object.keys(o).forEach(function (k) { if (!(k in f)) f[k] = o[k]; });
    W[name] = f; try { (0, eval)(name + ' = window.' + name); } catch (e) {}
  };
  var HIDE_IN = ['renderTabs', 'renderWarehouseNPC', 'renderTownShop', 'renderShopItems', 'renderAllyEquipmentManager', 'renderIsmaelExchange', 'renderArkataBuyback', 'renderLachesisSplit', 'renderIoExchange', 'renderShimizheExchange'];
  HIDE_IN.forEach(hideIn);
  W.addEventListener('load', function () { setTimeout(function () { HIDE_IN.forEach(hideIn); }, 4000); });
  // 不能存進倉庫（存進去會變成倉庫裡的道具、帳號餘額跟著變少）
  try { if (typeof WH_NO_STORE !== 'undefined' && WH_NO_STORE.indexOf(ID) < 0) WH_NO_STORE.push(ID); } catch (e) {}
  // 黑市上方：跟龍之鑽石一起顯示
  if (typeof W.pandoraRelicBalanceHTML === 'function') {
    var oB = W.pandoraRelicBalanceHTML;
    W.pandoraRelicBalanceHTML = function () { var h = oB.apply(this, arguments); try { var p = P(); if (ok(p)) h = String(h || '') + '<div class="text-sm" style="color:#fda4af;font-weight:700;margin-top:2px">🩸 血龍鑽：' + read().b.toLocaleString() + ' 顆（所有角色共用）</div>'; } catch (e) {} return h; };
  }
  W.addEventListener('load', function () { setTimeout(function () { try { sync(); } catch (e) {} }, 1500); });
})();

}catch(e){try{console.error("[pack] afk-blooddia.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-trade.js */
/* ============================================================================
 * afk-trade.js — 潘朵拉黑市「寄賣攤」（玩家之間一口價買賣；Ping 2026-11-16 定案）
 *
 *   伺服器：旅人頻道同一台（backend/heartbeat 的 /mkt/*），共用旅人身分（afk-heartbeat 的 uid＋token）。
 *   規則（伺服器把關，這裡只做提示）：
 *     ‧貨幣＝血龍鑽（afk_blood_dia，從「目前角色」背包扣、入帳）
 *     ‧定價下限 500、沒有上限；上架費 2%（無條件進位，按下就扣、不退）；成交手續費 5%（賣家實拿 95%）
 *     ‧上架 24 小時；同時最多 3 件；每天上架 3 次、購買 5 件（台灣時間 00:00 換日）
 *     ‧旅人身分建立 72 小時內不能上架（可以買）
 *     ‧同一件物品（物品編號）全服只能上架一次；買到、領回的物品會換新編號
 *   可以賣：可強化的武器／防具／飾品（+15 以下）、遺物、席琳遺骸、怪物卡片（一次 ≤10）、8 級以上的法術書（一次 ≤10）、卷軸（一次 ≤100）
 *   不能賣：上鎖的、身上穿的、消耗品、材料、任務道具、寵物、魔法娃娃等
 *   只能在村莊上架、購買、領取（野外只能瀏覽）。
 *   用完整備份或轉移碼還原、或匯入角色後 24 小時內不能上架和購買。
 *
 *   防重複（沒有雲端存檔，所以靠「先扣再送、記帳、對帳」）：
 *     上架：先記帳（localStorage afk_mkt_jr）→ 從背包拿走物品＋扣上架費 → 存檔 → 送出。
 *           伺服器明確拒絕＝退回物品與上架費；連線中斷＝留著帳，下次打開寄賣攤時跟伺服器對帳（有這筆＝完成，沒有＝退回）。
 *     購買：先記帳 → 扣血龍鑽 → 存檔 → 送出；同樣拒絕就退錢、中斷就對帳。
 *     交貨：伺服器的「待交貨」入帳後記在 afk_mkt_done（最多 300 筆）→ 存檔 → 回報「已收到」；回報沒送到也不會重複入帳。
 *   API：W.__afkTrade = { open, catOf, state }
 * ========================================================================== */
(function () {
  'use strict';
  var W = window, T = W.AFK_TOGGLES;
  if (T && T.register) T.register({ id: 'trade', name: '寄賣攤（潘朵拉黑市）', group: '遊戲內容', def: true,
    desc: '潘朵拉黑市多一個分頁：跟其他玩家用血龍鑽一口價買賣裝備、遺物、遺骸、卡片、法術書、卷軸（要連旅人伺服器）' });
  if (typeof DB === 'undefined' || !DB.items) return;
  var on = function () { return !T || T.enabled('trade'); };
  var BLOOD = 'afk_blood_dia';
  var RULE = { minPrice: 500, postFee: 0.02, saleFee: 0.05, listMs: 24 * 3600000, maxActive: 3, postPerDay: 3, buyPerDay: 5, cats: { equip: 1, relic: 1, remains: 1, card: 10, book: 10, scroll: 100 } };
  var CAT_N = { equip: '裝備', relic: '遺物', remains: '席琳遺骸', card: '卡片', book: '法術書', scroll: '卷軸' };
  var COOL_MS = 24 * 3600000, K_JR = 'afk_mkt_jr', K_DONE = 'afk_mkt_done', K_RESTORE = 'afk_mkt_restore';

  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var esc = function (x) { return String(x == null ? '' : x).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var fmt = function (n) { return Number(n || 0).toLocaleString(); };
  var get = function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } };
  var set = function (k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} };
  var jget = function (k, d) { try { var v = JSON.parse(get(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } };
  var HB = function () { return W.AFK_HEARTBEAT || null; };
  var api = function () { var h = HB(); try { return h && h.api ? h.api() : ''; } catch (e) { return ''; } };
  var inTown = function () { var id = (typeof mapState !== 'undefined' && mapState) ? mapState.current : ''; return !!(id && (DB.towns && DB.towns[id] || /^town_/.test(id))); };
  var plain = function (html) { var d = document.createElement('div'); d.innerHTML = html; return (d.textContent || '').replace(/\s+/g, ' ').trim(); };
  var nameOf = function (it) { try { return plain(getItemFullName(Object.assign({}, it, { cnt: 1 }))); } catch (e) { var d = DB.items[it.id]; return d ? d.n : it.id; } };
  var save = function () { try { if (typeof renderTabs === 'function') renderTabs(); if (typeof updateUI === 'function') updateUI(); if (typeof saveGame === 'function') saveGame(); } catch (e) { console.warn('[AFK-trade] save', e); } };
  var opId = function () { var a = new Uint8Array(12); (W.crypto || {}).getRandomValues ? crypto.getRandomValues(a) : a.forEach(function (_, i) { a[i] = Math.random() * 256; }); return 'op' + Date.now().toString(36) + Array.prototype.map.call(a, function (x) { return (x % 36).toString(36); }).join(''); };

  // ── 血龍鑽 ──
  var blood = function () { var p = P(); return p ? (p.inv || []).filter(function (i) { return i && i.id === BLOOD; }).reduce(function (n, i) { return n + (Number(i.cnt) || 1); }, 0) : 0; };
  var spendBlood = function (n) {
    var p = P(); if (!p || blood() < n) return false;
    for (var j = p.inv.length - 1; j >= 0 && n > 0; j--) { var it = p.inv[j]; if (!it || it.id !== BLOOD) continue; var q = Math.min(n, Number(it.cnt) || 1); it.cnt = (Number(it.cnt) || 1) - q; n -= q; if (it.cnt <= 0) p.inv.splice(j, 1); }
    return true;
  };
  var gainBlood = function (n) { if (n > 0) gainItem(BLOOD, n, true, true); };

  // ── 能不能賣 ──
  var catOf = function (it) {
    var d = it && DB.items[it.id]; if (!d || d.gmOnly || d.noTrade) return null;
    if (/^card_[psg]_/.test(it.id)) return 'card';
    if (d.type === 'skillbk') { var s = DB.skills && DB.skills[d.sk]; return s && Number(s.tier) >= 8 ? 'book' : null; }
    if (d.slot && /^rem_/.test(d.slot)) return 'remains';
    if (/卷軸/.test(d.n || '') && !d.relic && d.type !== 'wpn' && d.type !== 'arm' && d.type !== 'acc' && !d.quest && !d.questItem && d.type !== 'quest' && !/^(quest_|afk_q_|afk_aq_)/.test(it.id)) return 'scroll';   // 11-17：卷軸（一次 ≤100）
    if (d.relic || (typeof isRelic === 'function' && isRelic(d))) return 'relic';
    if (((d.type === 'wpn' && !d.isArrow) || d.type === 'arm' || d.type === 'acc') && !d.noEnhance && !/^(doll|mio|sigil|engrave|petarm|petwpn)$/.test(d.slot || '')) return 'equip';
    return null;
  };
  var whyNot = function (it) {
    if (!catOf(it)) return '這類物品不能上架';
    if (it.lock) return '已上鎖（先解鎖）';
    try { if (W.__afkAcSealedItem && W.__afkAcSealedItem(it)) return '封印中的道具不能上架'; } catch (e) {}   // Ping 11-18 20:10
    if (typeof W.__afkTagHasHoles === 'function' && W.__afkTagHasHoles(it)) return '開了卡洞（標籤卡）的裝備不能上架';
    if ((Number(it.en) || 0) > 15) return '強化超過 +15';
    return '';
  };

  // ── 物品資料只留認得的欄位（11-16 資安：跟伺服器 market.mjs cleanItem 同一套）──
  //   遺物的能力一律由物品編號重建（__afkRelicData.ensure 會檢查 +15／昇華 5／進化 9 的上限），不吃物品身上夾帶的數值。
  var ANC = { eternal: 1, immortal: 1, primordial: 1, ancient: 1 };
  var int = function (v, lo, hi) { var n = Number(v); return Number.isSafeInteger(n) && n >= lo && n <= hi ? n : NaN; };
  var cleanItem = function (it) {
    try {
      if (!it || typeof it !== 'object' || typeof it.id !== 'string' || it.id.length > 160) return null;
      var id = it.id;
      if (id.indexOf('~') >= 0) { if (!(W.__afkRelicData && W.__afkRelicData.ensure && W.__afkRelicData.ensure(id))) return null; }
      var d = DB.items[id]; if (!d || d.gmOnly || d.noTrade) return null;
      var o = { id: id, uid: String(it.uid || ''), cnt: int(it.cnt == null ? 1 : it.cnt, 1, 100), en: int(it.en == null ? 0 : it.en, -20, 15) };
      if (isNaN(o.cnt) || isNaN(o.en)) return null;
      if (it.bless != null && it.bless !== false) { if (it.bless === true || it.bless === 'cursed') o.bless = it.bless; else return null; }
      if (it.anc != null && it.anc !== false) { if (it.anc === true || ANC[it.anc]) o.anc = it.anc; else return null; }
      if (it.attr != null && it.attr !== false) { if (/^(fr|wa|wi|ea)[1-5]$/.test(String(it.attr))) o.attr = it.attr; else return null; }
      if (it.attrMagic != null && it.attrMagic !== false) { if (typeof it.attrMagic === 'string' && DB.skills && DB.skills[it.attrMagic]) o.attrMagic = it.attrMagic; else return null; }
      if (it.attrMagicStar != null) { o.attrMagicStar = int(it.attrMagicStar, 1, 5); if (isNaN(o.attrMagicStar)) return null; }
      if (it.seteff != null && it.seteff !== false) { if (/^[\u3400-\u9fff]{2,3}$/.test(String(it.seteff))) o.seteff = it.seteff; else return null; }
      ['ancLv', 'blessLv'].forEach(function (k) { if (it[k] != null) o[k] = int(it[k], 0, 5); });
      if (it.rbLv != null) o.rbLv = int(it.rbLv, 0, 50);
      if (['ancLv', 'blessLv', 'rbLv'].some(function (k) { return k in o && isNaN(o[k]); })) return null;
      if (it.gw != null) { if (Array.isArray(it.gw) && it.gw.length <= 3 && it.gw.every(function (x) { return /^[a-z]{2,4}\d{1,2}$/.test(String(x)); })) o.gw = it.gw.slice(); else return null; }
      var oc = catOf(o); if (!oc || o.cnt > (RULE.cats[oc] || 1)) return null;   // 11-23：數量上限照分類（卷軸 100、卡片與法術書 10、其餘 1）；原本一律 10，卷軸超過 10 張會上架失敗
      return o;
    } catch (e) { return null; }
  };

  // ── 物品進背包（交貨）──
  var addItem = function (src) {
    var p = P(); if (!p) throw new Error('沒有角色');
    var o = cleanItem(src);
    if (!o) throw new Error('物品資料不正確（' + String(src && src.id || '?').slice(0, 40) + '）');
    o.cnt = Math.max(1, Math.floor(Number(o.cnt) || 1)); o.uid = typeof uid === 'function' ? uid() : Math.random().toString(36).slice(2, 11); o.lock = false; o.junk = false;
    try { if (typeof registerEquipObtained === 'function') registerEquipObtained(o.id); if (typeof registerMiscObtained === 'function') registerMiscObtained(o.id); if (typeof registerRelicObtained === 'function') registerRelicObtained(o.id); } catch (e) {}
    var ex = !o.gw && typeof sameItemSig === 'function' ? p.inv.find(function (i) { return i && !i.gw && !i.lock && sameItemSig(i, o); }) : null;
    if (ex) ex.cnt = (Number(ex.cnt) || 1) + o.cnt; else p.inv.push(o);
    try { if (W.__afkTpAbsorb) W.__afkTpAbsorb(); } catch (e) {}   // 11-16：伺服器交貨是非同步流程，交完立刻記成正常取得
  };

  // ── 記帳 ──
  var jr = function () { return jget(K_JR, []); };
  var jrSet = function (a) { set(K_JR, a.length ? JSON.stringify(a) : null); };
  var done = function () { return jget(K_DONE, []); };
  var markDone = function (id) { var a = done(); if (a.indexOf(id) < 0) a.push(id); set(K_DONE, JSON.stringify(a.slice(-300))); };
  var restoreLeft = function () {   // 11-23：瀏覽器紀錄與存檔裡的紀錄取比較晚的，互相補回
    var t = Number(get(K_RESTORE) || 0) || 0, p = P(), now = Date.now();
    if (p) { var s = Number(p._mktRestoreAt) || 0; if (s > now) s = p._mktRestoreAt = now; if (t > now) t = now; if (t > s) p._mktRestoreAt = t; else if (s > t) { t = s; set(K_RESTORE, String(t)); } }
    return t ? Math.max(0, t + COOL_MS - now) : 0;
  };

  // ── 連線 ──
  function req(method, path, b) {
    var u = api(); if (!u) return Promise.reject(Object.assign(new Error('旅人伺服器還沒設定。'), { status: 0, final: true }));
    var o = { method: method, headers: {} }; if (b) { o.headers['content-type'] = 'application/json'; o.body = JSON.stringify(b); }
    return fetch(u + path, o).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (d) { if (!r.ok) throw Object.assign(new Error(d.error || ('伺服器回應錯誤（' + r.status + '）')), { status: r.status, final: r.status >= 400 && r.status < 500 }); return d; });
    }, function () { throw Object.assign(new Error('連不上旅人伺服器，請稍後再試。'), { status: 0, net: true }); });
  }
  var who = function () { var h = HB(); if (!h || !h.ensureId) return Promise.reject(new Error('旅人頻道沒有載入。')); return h.ensureId(); };
  var authed = function (path, b) { return who().then(function (id) { return req('POST', path, Object.assign({ uid: id.uid, token: id.token }, b || {})); }); };

  // ── 狀態 ──
  var S = { view: 'browse', cat: '', q: '', sort: 'new', page: 1, list: null, more: false, mine: null, busy: false, msg: '', err: '', sel: null, price: '', pcat: '', pq: '', ask: null, loadedAt: 0 };
  W.__afkTrade = { state: S };
  var paint = function () { try { if (W.__afkBloodDia && W.__afkBloodDia.rerender) W.__afkBloodDia.rerender(); } catch (e) {} };
  var note = function (m, bad) { if (bad) { S.err = m; S.msg = ''; } else { S.msg = m; S.err = ''; } paint(); };

  // 對帳＋交貨（打開寄賣攤、上架／購買之後都跑一次）
  function sync() {
    return authed('/mkt/mine').then(function (m) {
      if (S.err && /連不上/.test(S.err)) S.err = '';
      S.mine = m; if (m.rules) RULE = Object.assign(RULE, m.rules);
      var p = P(), changed = false, now = Date.now(), left = [];
      jr().forEach(function (j) {
        if (j.t === 'post') {
          if ((m.listings || []).some(function (l) { return l.op === j.op; })) { changed = true; return; }
          if (now - j.at < 15000) { left.push(j); return; }
          if (p && j.slot === currentSlotSafe()) { try { addItem(j.item); gainBlood(j.fee); changed = true; S.msg = '上次上架沒有完成，「' + j.name + '」和上架費已退回。'; return; } catch (e) {} }
          left.push(j); return;
        }
        if (j.t === 'buy') {
          var got = (m.bought || []).some(function (b) { return b.id === j.id; }) || (m.deliveries || []).some(function (d) { return d.kind === 'bought' && d.listing_id === j.id; }) || done().indexOf('L' + j.id) >= 0;
          if (got) { changed = true; return; }
          if (now - j.at < 15000) { left.push(j); return; }
          if (p && j.slot === currentSlotSafe()) { gainBlood(j.price); changed = true; S.msg = '上次購買沒有完成，' + fmt(j.price) + ' 顆血龍鑽已退回。'; return; }
          left.push(j); return;
        }
      });
      jrSet(left);
      if (changed) save();
      return deliver(m.deliveries || [], true);
    });
  }
  var currentSlotSafe = function () { try { return typeof currentSlot !== 'undefined' ? currentSlot : 0; } catch (e) { return 0; } };

  // 管理員發送的道具（11-19 Ping：補償、活動獎勵；kind＝gift，payload＝{ k：道具名稱或物品編號, cnt, en, note }）
  var giftId = function (k) {
    k = String(k == null ? '' : k).trim(); if (!k) return null;
    if (DB.items[k]) return k;
    if (k.indexOf('~') >= 0) { try { if (W.__afkRelicData && W.__afkRelicData.ensure && W.__afkRelicData.ensure(k)) return k; } catch (e) {} return null; }
    var hit = null; Object.keys(DB.items).some(function (id) { var d = DB.items[id]; if (d && d.n === k && id.indexOf('~') < 0) { hit = id; return true; } return false; });
    return hit;
  };
  var giftText = function (g) { return (DB.items[giftId(g.k)] || {}).n || g.k; };
  var grantGift = function (g) {
    var p = P(); if (!p) throw new Error('沒有角色');
    var id = giftId(g.k); if (!id) throw new Error('找不到道具「' + g.k + '」');
    var n = Math.max(1, Math.floor(Number(g.cnt) || 1)), en = Math.floor(Number(g.en) || 0), d = DB.items[id];
    if (en && (d.type === 'wpn' || d.type === 'arm' || d.type === 'acc')) {
      for (var i = 0; i < Math.min(n, 200); i++) p.inv.push({ id: id, uid: typeof uid === 'function' ? uid() : Math.random().toString(36).slice(2, 11), cnt: 1, en: en, lock: false, junk: false });
      try { if (typeof registerEquipObtained === 'function') registerEquipObtained(id); if (typeof registerRelicObtained === 'function') registerRelicObtained(id); } catch (e) {}
    } else gainItem(id, n, true, true);
    try { if (W.__afkTpAbsorb) W.__afkTpAbsorb(); } catch (e) {}
    return d.n + (n > 1 ? ' ×' + fmt(n) : '') + (en ? ' +' + en : '');
  };

  // 交貨：auto＝只自動回報「已經入帳過」的，真正入帳要玩家按「領取」（要在村莊、進目前角色）
  function deliver(list, auto, only) {
    // 11-23：真正入帳前先跟伺服器「領取」——伺服器標記已領後才把內容交回來，同一筆只會發一次。
    //        伺服器還沒更新（沒有領取功能）時照舊：先入帳、再回報。
    var p = P(), dn = done(), ack = [], want = [];
    list.forEach(function (d) {
      if (dn.indexOf(d.id) >= 0) { ack.push(d.id); return; }
      if (auto || (only && only.indexOf(d.id) < 0) || !p) return;
      want.push(d);
    });
    var credit = function (items) {
      var got = [], fails = [];
      items.forEach(function (d) {
        try {
          var gt = null;
          if (d.kind === 'proceeds') gainBlood(Number(d.payload.blood) || 0);
          else if (d.kind === 'gift') gt = grantGift(d.payload);
          else addItem(d.payload.item);
          markDone(d.id); if (d.kind === 'bought') markDone('L' + d.listing_id);
          got.push(gt ? '管理員發送的 ' + gt : d.kind === 'proceeds' ? '血龍鑽 ' + fmt(d.payload.blood) + ' 顆（' + d.payload.name + ' 賣出）' : d.payload.name + (d.kind === 'returned' ? '（退回）' : ''));
        } catch (e) { fails.push((d.payload && (d.payload.name || d.payload.k)) + '：' + e.message); }
      });
      if (got.length) { save(); try { logSys('<span class="text-amber-300 font-bold">🏮 寄賣攤：領到 ' + esc(got.join('、')) + '。</span>'); } catch (e) {} }
      if (fails.length) S.err = '有東西領不到：' + fails.join('；');
      return got;
    };
    var prune = function (ids) { if (S.mine) S.mine.deliveries = (S.mine.deliveries || []).filter(function (x) { return ids.indexOf(x.id) < 0; }); };
    var sendAck = function (ids, got) { if (!ids.length) return Promise.resolve(got); return authed('/mkt/ack', { ids: ids }).then(function () { prune(ids); return got; }, function () { return got; }); };
    if (!want.length) return sendAck(ack, []);
    return authed('/mkt/claim', { ids: want.map(function (d) { return d.id; }) }).then(function (r) {
      var items = (r && r.claimed) || [], ids = items.map(function (x) { return x.id; });
      var got = credit(items); prune(ids);
      if (items.length < want.length && !got.length && !S.err) S.err = '這幾筆已經領過了。';
      return sendAck(ack, got);
    }, function (e) {
      if (e && e.status === 404) { var got = credit(want); return sendAck(ack.concat(want.filter(function (d) { return done().indexOf(d.id) >= 0; }).map(function (d) { return d.id; })), got); }
      S.err = '領取失敗：' + ((e && e.message) || '連線中斷') + '，請稍後再領。';
      return sendAck(ack, []);
    });
  }

  function load() {
    S.busy = true; S.err = ''; paint();
    var qs = '?sort=' + S.sort + '&page=' + S.page + (S.cat ? '&cat=' + S.cat : '') + (S.q ? '&q=' + encodeURIComponent(S.q) : '');
    return Promise.all([req('GET', '/mkt/list' + qs).then(function (d) { S.list = d.items || []; S.more = !!d.more; }), sync()])
      .catch(function (e) { S.err = e.message; })
      .then(function () { S.busy = false; S.loadedAt = Date.now(); paint(); });
  }

  // ── 上架 ──
  var stackOf = function (uidv) { var p = P(); return p && (p.inv || []).find(function (i) { return i && i.uid === uidv; }); };
  function doPost() {
    var p = P(), it = S.sel && stackOf(S.sel.uid);
    if (!p || !it) return note('找不到要上架的物品。', true);
    var cat = catOf(it), bad = whyNot(it); if (bad) return note(bad, true);
    var k = Math.max(1, Math.min(RULE.cats[cat] || 1, Math.floor(Number(S.sel.cnt) || 1), Number(it.cnt) || 1));
    var price = Math.floor(Number(S.price));
    if (!(price >= RULE.minPrice)) return note('定價最少 ' + fmt(RULE.minPrice) + ' 顆血龍鑽。', true);
    var fee = Math.ceil(price * RULE.postFee);
    if (blood() < fee) return note('血龍鑽不夠付上架費（' + fmt(fee) + ' 顆）。', true);
    var before = Number(it.cnt) || 1;
    var snap = cleanItem(Object.assign({}, it, { cnt: k }));
    if (!snap) return note('這件物品的資料不正確，不能上架。', true);
    snap.uid = before > 1 ? it.uid + ':' + before : it.uid;
    var name = nameOf(it), op = opId();
    var a = jr(); a.push({ t: 'post', op: op, item: snap, fee: fee, name: name, at: Date.now(), slot: currentSlotSafe() }); jrSet(a);
    it.cnt = before - k; if (it.cnt <= 0) p.inv.splice(p.inv.indexOf(it), 1);
    spendBlood(fee); save();
    S.busy = true; S.ask = null; paint();
    return authed('/mkt/post', { op: op, name: String(p.name || '旅人').slice(0, 12), cat: cat, price: price, itemName: name.slice(0, 60), item: snap }).then(function (r) {
      jrSet(jr().filter(function (j) { return j.op !== op; }));
      S.sel = null; S.price = ''; S.view = 'mine';
      note('「' + name + '」上架了：定價 ' + fmt(price) + '，上架費 ' + fmt(r.fee) + ' 顆，24 小時後沒賣掉會退回。');
      return load();
    }, function (e) {
      if (e.final || (e.status && !e.net)) {
        jrSet(jr().filter(function (j) { return j.op !== op; }));
        try { addItem(snap); gainBlood(fee); } catch (er) {}
        save(); note(e.message + '（物品和上架費已退回）', true);
      } else note(e.message + ' 下次打開寄賣攤會自動確認這筆上架。', true);
      S.busy = false; paint();
    });
  }

  // ── 購買 ──
  function doBuy(row) {
    var p = P(); if (!p) return;
    if (blood() < row.price) return note('血龍鑽不夠（要 ' + fmt(row.price) + ' 顆）。', true);
    var a = jr(); a.push({ t: 'buy', id: row.id, price: row.price, name: row.name, at: Date.now(), slot: currentSlotSafe() }); jrSet(a);
    spendBlood(row.price); save();
    S.busy = true; S.ask = null; paint();
    return authed('/mkt/buy', { id: row.id, price: row.price, name: String(p.name || '旅人').slice(0, 12) }).then(function (r) {
      return deliver([r.delivery], false, [r.delivery.id]).then(function () {
        jrSet(jr().filter(function (j) { return !(j.t === 'buy' && j.id === row.id); }));
        note('買到「' + row.name + '」，已放進背包（花了 ' + fmt(row.price) + ' 顆血龍鑽）。');
        return load();
      });
    }, function (e) {
      if (e.final || (e.status && !e.net)) {
        jrSet(jr().filter(function (j) { return !(j.t === 'buy' && j.id === row.id); }));
        gainBlood(row.price); save(); note(e.message + '（血龍鑽已退回）', true);
      } else note(e.message + ' 下次打開寄賣攤會自動確認這筆購買。', true);
      S.busy = false; paint(); if (e.status === 409) load();
    });
  }
  function doCancel(id) {
    S.busy = true; paint();
    return authed('/mkt/cancel', { id: id }).then(function () { note('已下架，物品在「我的攤位」領回（上架費不退）。'); return load(); }, function (e) { S.busy = false; note(e.message, true); });
  }
  function doClaim(ids) {
    if (!inTown()) return note('要在村莊才能領取。', true);
    S.busy = true; paint();
    return deliver((S.mine && S.mine.deliveries) || [], false, ids).then(function (got) { S.busy = false; if (got.length) note('領到：' + got.join('、') + '。'); else paint(); });
  }

  // ── 畫面 ──
  var css = function () {
    if (document.getElementById('afk-trade-css')) return;
    var s = document.createElement('style'); s.id = 'afk-trade-css';
    s.textContent = '.afk-tr{padding:8px 10px;color:#e2e8f0;font-size:14px;max-width:760px;margin:0 auto;width:100%;display:flex;flex-direction:column;gap:8px;min-height:0;overflow:auto}'
      + '.afk-tr .bar{display:flex;gap:6px;flex-wrap:wrap;align-items:center}'
      + '.afk-tr .top{display:flex;gap:12px;flex-wrap:wrap;color:#cbd5e1;font-size:13px}.afk-tr .top b{color:#fda4af}'
      + '.afk-tr button{padding:5px 11px;border-radius:6px;border:1px solid #92400e;background:#3a2410;color:#fcd34d;font-weight:700;font-size:13px;cursor:pointer}'
      + '.afk-tr button.on,.afk-tr button.go{background:#b45309;color:#fff;border-color:#f59e0b}.afk-tr button[disabled]{opacity:.45;cursor:not-allowed}'
      + '.afk-tr input,.afk-tr select{background:#0f172a;color:#fde68a;border:1px solid #475569;border-radius:6px;padding:5px 8px;font-size:14px}'
      + '.afk-tr .row{display:flex;gap:10px;align-items:center;background:#1e1b2e;border:1px solid #3f3a55;border-radius:8px;padding:8px 10px}'
      + '.afk-tr .row.sel{border-color:#f59e0b;background:#2a1d0c}.afk-tr .row .main{flex:1;min-width:0}.afk-tr .row .nm{font-weight:700;overflow-wrap:anywhere}'
      + '.afk-tr .row .sub{color:#94a3b8;font-size:12px}.afk-tr .row .pr{color:#fda4af;font-weight:700;white-space:nowrap}'
      + '.afk-tr .ax-ico{width:40px;height:40px;flex-shrink:0;border:1px solid #475569;border-radius:6px;background:#0b1220;display:flex;align-items:center;justify-content:center}.afk-tr .ax-ico img{max-width:36px;max-height:36px}'
      + '.afk-tr .err{color:#fca5a5}.afk-tr .ok{color:#86efac}.afk-tr .dim{color:#94a3b8;font-size:12.5px}.afk-tr .red{color:#fca5a5}'
      + '.afk-tr .badge{display:inline-block;min-width:18px;padding:0 5px;border-radius:9px;background:#dc2626;color:#fff;font-size:11px;margin-left:4px}'
      + '.afk-tr details{background:#151320;border:1px solid #3f3a55;border-radius:8px;padding:6px 10px}.afk-tr summary{cursor:pointer;color:#fcd34d}';
    document.head.appendChild(s);
  };
  var ico = function (id) { var K = W.__afkNpcKit; return K && K.itemIco ? K.itemIco(id) : ''; };
  var tleft = function (t) { var ms = t - Date.now(); if (ms <= 0) return '已到期'; var h = Math.floor(ms / 3600000), m = Math.floor(ms % 3600000 / 60000); return (h ? h + ' 小時 ' : '') + m + ' 分'; };
  var rulesHtml = function () {
    return '<details><summary>規則</summary><div class="dim" style="line-height:1.7">'
      + '‧用<b>血龍鑽</b>一口價買賣（血龍鑽所有角色共用）。<br>'
      + '‧定價最少 ' + fmt(RULE.minPrice) + ' 顆；上架費 ' + Math.round(RULE.postFee * 100) + '%（按下上架就扣、不退）；賣出時扣成交手續費 ' + Math.round(RULE.saleFee * 100) + '%。<br>'
      + '‧上架 24 小時，沒賣掉自動退回；同時最多 ' + RULE.maxActive + ' 件；每天上架 ' + RULE.postPerDay + ' 次、購買 ' + RULE.buyPerDay + ' 件（台灣時間 00:00 換日）。<br>'
      + '‧可以賣：武器、防具、飾品（+15 以下）、遺物、席琳遺骸、怪物卡片（一次最多 10 張）、8 級以上的法術書（一次最多 10 本）、卷軸（一次最多 100 張）。上鎖的要先解鎖。<br>'
      + '‧同一件物品只能上架一次；買到的物品可以再賣。<br>'
      + '‧新的旅人身分 72 小時內不能上架（可以買）。用備份、轉移碼還原或匯入角色後 24 小時內不能上架和購買。<br>'
      + '‧只能在村莊上架、購買、領取；野外可以瀏覽。賣出的血龍鑽、退回的物品在「我的攤位」領取，30 天內沒領會作廢。'
      + '</div></details>';
  };
  function html() {
    var p = P(), m = S.mine, pend = m ? (m.deliveries || []).length : 0;
    if (!api()) return '<div class="afk-tr"><div class="err">旅人伺服器還沒設定，寄賣攤暫時不能用。</div></div>';
    var h = '<div class="afk-tr" id="afk-tr-page"><div style="font-size:16px;font-weight:700;color:#fcd34d">🏮 寄賣攤 <span class="dim" style="font-weight:400">跟其他冒險者用血龍鑽一口價買賣</span></div>';
    h += '<div class="top"><span>血龍鑽 <b>' + fmt(blood()) + '</b></span>'
      + (m ? '<span>今天上架 ' + m.today.posts + '／' + RULE.postPerDay + '</span><span>今天購買 ' + m.today.buys + '／' + RULE.buyPerDay + '</span><span>上架中 ' + m.active + '／' + RULE.maxActive + '</span>' : '')
      + (inTown() ? '' : '<span class="red">在野外只能瀏覽</span>') + '</div>';
    var cool = restoreLeft(); if (cool) h += '<div class="red">剛還原過存檔，還要 ' + tleft(Date.now() + cool) + '才能上架和購買。</div>';
    if (m && m.banned) h += '<div class="red">這個旅人身分已被停用：不能上架和購買，已成交的東西仍可領取。</div>';
    h += '<div class="bar">' + [['browse', '🛒 逛攤位'], ['sell', '📦 我要上架'], ['mine', '📋 我的攤位']].map(function (v) { return '<button type="button" data-tr="view:' + v[0] + '"' + (S.view === v[0] ? ' class="on"' : '') + '>' + v[1] + (v[0] === 'mine' && pend ? '<span class="badge">' + pend + '</span>' : '') + '</button>'; }).join('')
      + '<button type="button" data-tr="reload" style="margin-left:auto"' + (S.busy ? ' disabled' : '') + '>' + (S.busy ? '讀取中…' : '重新整理') + '</button></div>';
    if (S.err) h += '<div class="err">' + esc(S.err) + '</div>'; if (S.msg) h += '<div class="ok">' + esc(S.msg) + '</div>';
    if (S.view === 'browse') h += browseHtml();
    else if (S.view === 'sell') h += sellHtml();
    else h += mineHtml();
    h += rulesHtml() + '</div>';
    return h;
  }
  function browseHtml() {
    var h = '<div class="bar"><select data-tr-in="cat" aria-label="分類"><option value="">全部分類</option>' + Object.keys(CAT_N).map(function (k) { return '<option value="' + k + '"' + (S.cat === k ? ' selected' : '') + '>' + CAT_N[k] + '</option>'; }).join('') + '</select>'
      + '<input data-tr-in="q" placeholder="搜尋名稱" value="' + esc(S.q) + '" style="width:130px">'
      + '<select data-tr-in="sort" aria-label="排序"><option value="new">最新</option><option value="cheap"' + (S.sort === 'cheap' ? ' selected' : '') + '>便宜→貴</option><option value="dear"' + (S.sort === 'dear' ? ' selected' : '') + '>貴→便宜</option></select>'
      + '<button type="button" data-tr="search">搜尋</button></div>';
    if (!S.list) return h + '<div class="dim">讀取中…</div>';
    if (!S.list.length) return h + '<div class="dim">目前沒有東西在賣。</div>';
    var mineIds = S.mine ? (S.mine.listings || []).map(function (l) { return l.id; }) : [];
    S.list.forEach(function (r) {
      var own = mineIds.indexOf(r.id) >= 0, asking = S.ask && S.ask.t === 'buy' && S.ask.id === r.id;
      var ci = cleanItem(r.item), full; try { full = ci ? getItemFullName(ci) : esc(r.name) + ' <span class="red">（資料異常，不能買）</span>'; } catch (e) { full = esc(r.name); }
      h += '<div class="row">' + ico(ci ? ci.id : '') + '<div class="main"><div class="nm">' + full + (r.cnt > 1 ? ' ×' + r.cnt : '') + '</div><div class="sub">' + (CAT_N[r.cat] || '') + '・賣家 ' + esc(r.seller) + '・剩 ' + tleft(r.exp) + '</div>'
        + (asking ? '<div class="bar" style="margin-top:4px"><span class="ok">確定用 ' + fmt(r.price) + ' 顆血龍鑽買？</span><button type="button" class="go" data-tr="buyok:' + r.id + '">確定</button><button type="button" data-tr="no">取消</button></div>' : '') + '</div>'
        + '<div class="pr">' + fmt(r.price) + ' 🩸</div>'
        + (own ? '<span class="dim">自己的</span>' : '<button type="button" data-tr="buy:' + r.id + '"' + (ci && canTrade() && blood() >= r.price && !S.busy ? '' : ' disabled') + '>購買</button>') + '</div>';
    });
    h += '<div class="bar">' + (S.page > 1 ? '<button type="button" data-tr="page:-1">上一頁</button>' : '') + '<span class="dim">第 ' + S.page + ' 頁</span>' + (S.more ? '<button type="button" data-tr="page:1">下一頁</button>' : '') + '</div>';
    return h;
  }
  var canTrade = function () { return inTown() && !restoreLeft() && !(S.mine && S.mine.banned); };
  function sellHtml() {
    var p = P(); if (!p) return '<div class="dim">請先進入遊戲。</div>';
    var m = S.mine, h = '';
    if (m && Date.now() < m.postFrom) h += '<div class="red">旅人身分建立未滿 72 小時，' + tleft(m.postFrom) + '後才能上架（可以先購買）。</div>';
    if (S.sel) {
      var it = stackOf(S.sel.uid);
      if (!it) { S.sel = null; } else {
        var cat = catOf(it), max = Math.min(RULE.cats[cat] || 1, Number(it.cnt) || 1), price = Math.floor(Number(S.price)) || 0, fee = Math.ceil(price * RULE.postFee), net = price - Math.ceil(price * RULE.saleFee);
        var full; try { full = getItemFullName(Object.assign({}, it, { cnt: 1 })); } catch (e) { full = esc(nameOf(it)); }
        h += '<div class="row sel">' + ico(it.id) + '<div class="main"><div class="nm">' + full + '</div><div class="sub">' + CAT_N[cat] + (max > 1 ? '・背包有 ' + fmt(it.cnt) : '') + '</div></div><button type="button" data-tr="unsel">換一件</button></div>'
          + '<div class="bar">' + (max > 1 ? '數量 <input data-tr-in="cnt" type="number" min="1" max="' + max + '" value="' + esc(S.sel.cnt || 1) + '" style="width:70px">' : '')
          + '定價 <input data-tr-in="price" type="number" min="' + RULE.minPrice + '" step="1" inputmode="numeric" placeholder="最少 ' + RULE.minPrice + '" value="' + esc(S.price) + '" style="width:130px"> 顆血龍鑽</div>'
          + '<div class="dim">上架費 ' + fmt(fee) + ' 顆（現在扣、不退）；賣出後拿到 ' + fmt(Math.max(0, net)) + ' 顆（扣成交手續費 ' + Math.round(RULE.saleFee * 100) + '%）；上架 24 小時。</div>';
        var okp = price >= RULE.minPrice && blood() >= fee && canTrade() && !(m && Date.now() < m.postFrom) && !S.busy;
        if (S.ask && S.ask.t === 'post') h += '<div class="bar"><span class="ok">確定上架？物品會交給伺服器保管，上架費 ' + fmt(fee) + ' 顆不退。</span><button type="button" class="go" data-tr="postok">確定上架</button><button type="button" data-tr="no">取消</button></div>';
        else h += '<div class="bar"><button type="button" class="go" data-tr="post"' + (okp ? '' : ' disabled') + '>上架</button>' + (blood() < fee && price ? '<span class="red">血龍鑽不夠付上架費</span>' : '') + '</div>';
        return h;
      }
    }
    h += '<div class="bar"><select data-tr-in="pcat" aria-label="分類"><option value="">全部可賣的</option>' + Object.keys(CAT_N).map(function (k) { return '<option value="' + k + '"' + (S.pcat === k ? ' selected' : '') + '>' + CAT_N[k] + '</option>'; }).join('') + '</select><input data-tr-in="pq" placeholder="搜尋背包" value="' + esc(S.pq) + '" style="width:130px"><span class="dim">倉庫的東西要先取出來</span></div>';
    var rows = (p.inv || []).filter(function (it) { var c = it && !it.lock && catOf(it); return c && (!S.pcat || c === S.pcat) && (!S.pq || nameOf(it).indexOf(S.pq) >= 0); });
    h += '<div class="dim">上鎖的物品不會列在這裡（要賣先解鎖）。</div>';   // 11-17 Ping：上鎖的遺物太多會搞錯
    if (!rows.length) return h + '<div class="dim">背包裡沒有可以上架的東西。</div>';
    rows.slice(0, 120).forEach(function (it) {
      var bad = whyNot(it), full; try { full = getItemFullName(it); } catch (e) { full = esc(nameOf(it)); }
      h += '<div class="row">' + ico(it.id) + '<div class="main"><div class="nm">' + full + '</div><div class="sub">' + CAT_N[catOf(it)] + (bad ? '・<span class="red">' + bad + '</span>' : '') + '</div></div><button type="button" data-tr="pick:' + esc(it.uid) + '"' + (bad ? ' disabled' : '') + '>選這件</button></div>';
    });
    if (rows.length > 120) h += '<div class="dim">只列前 120 件，請用分類或搜尋縮小範圍。</div>';
    return h;
  }
  function mineHtml() {
    var m = S.mine; if (!m) return '<div class="dim">讀取中…</div>';
    var h = '', dl = m.deliveries || [];
    if (dl.length) {
      h += '<div class="bar"><b>待領取</b><button type="button" class="go" data-tr="claimall"' + (inTown() && !S.busy ? '' : ' disabled') + '>全部領到目前角色</button>' + (inTown() ? '' : '<span class="red">要在村莊才能領</span>') + '</div>';
      dl.forEach(function (d) {
        var t = d.kind === 'proceeds' ? '賣出「' + esc(d.payload.name) + '」（買家 ' + esc(d.payload.to) + '）：血龍鑽 ' + fmt(d.payload.blood) + ' 顆（成交 ' + fmt(d.payload.price) + '，手續費 ' + fmt(d.payload.fee) + '）'
          : d.kind === 'returned' ? '退回「' + esc(d.payload.name) + '」' + ({ expired: '（24 小時沒賣掉）', cancel: '（你下架的）' }[d.payload.why] || '（' + esc(d.payload.why || '') + '）')
          : d.kind === 'gift' ? '管理員發送「' + esc(giftText(d.payload)) + '」' + (d.payload.cnt > 1 ? ' ×' + fmt(d.payload.cnt) : '') + (d.payload.en ? ' +' + d.payload.en : '') + (d.payload.note ? '（' + esc(d.payload.note) + '）' : '')
          : '買到「' + esc(d.payload.name) + '」';
        h += '<div class="row">' + (d.kind === 'proceeds' ? ico(BLOOD) : d.kind === 'gift' ? ico(giftId(d.payload.k)) : ico(d.payload.item && d.payload.item.id)) + '<div class="main"><div class="nm">' + t + '</div><div class="sub">' + new Date(d.created_at).toLocaleString('zh-TW', { hour12: false }) + '・30 天內沒領會作廢</div></div><button type="button" data-tr="claim:' + d.id + '"' + (inTown() && !S.busy ? '' : ' disabled') + '>領取</button></div>';
      });
    }
    var ST = { active: '上架中', sold: '已賣出', expired: '過期退回', cancelled: '已下架', removed: '被管理者下架' };
    h += '<div class="bar"><b>我的上架（30 天內）</b></div>';
    if (!(m.listings || []).length) h += '<div class="dim">還沒有上架紀錄。</div>';
    (m.listings || []).forEach(function (l) {
      var act = l.status === 'active' && l.expires_at > Date.now();
      h += '<div class="row"><div class="main"><div class="nm">' + esc(l.item_name) + (l.cnt > 1 ? ' ×' + l.cnt : '') + '</div><div class="sub">' + (ST[l.status] || l.status) + (act ? '・剩 ' + tleft(l.expires_at) : '') + (l.buyer_name ? '・買家 ' + esc(l.buyer_name) : '') + '・上架費 ' + fmt(l.fee) + '</div></div><div class="pr">' + fmt(l.price) + ' 🩸</div>'
        + (act ? '<button type="button" data-tr="cancel:' + l.id + '"' + (S.busy ? ' disabled' : '') + '>下架</button>' : '') + '</div>';
    });
    if ((m.bought || []).length) { h += '<div class="bar"><b>我買到的（30 天內）</b></div>'; m.bought.forEach(function (b) { h += '<div class="row"><div class="main"><div class="nm">' + esc(b.item_name) + '</div><div class="sub">賣家 ' + esc(b.seller_name) + '・' + new Date(b.closed_at).toLocaleString('zh-TW', { hour12: false }) + '</div></div><div class="pr">' + fmt(b.price) + ' 🩸</div></div>'; }); }
    return h;
  }
  function click(a, el) {
    S.err = ''; if (a !== 'reload') S.msg = '';
    var t = a.split(':'), k = t[0], v = t.slice(1).join(':');
    if (k === 'view') { S.view = v; S.ask = null; if (v === 'browse' && !S.list) return load(); return paint(); }
    if (k === 'reload') return load();
    if (k === 'search') { S.page = 1; return load(); }
    if (k === 'page') { S.page = Math.max(1, S.page + Number(v)); return load(); }
    if (k === 'no') { S.ask = null; return paint(); }
    if (k === 'buy') { if (!canTrade()) return note(inTown() ? '現在不能購買。' : '要在村莊才能購買。', true); S.ask = { t: 'buy', id: Number(v) }; return paint(); }
    if (k === 'buyok') { var row = (S.list || []).find(function (r) { return r.id === Number(v); }); if (row && canTrade()) return doBuy(row); return; }
    if (k === 'pick') { S.sel = { uid: v, cnt: 1 }; S.ask = null; return paint(); }
    if (k === 'unsel') { S.sel = null; S.ask = null; return paint(); }
    if (k === 'post') { if (!canTrade()) return note(inTown() ? '現在不能上架。' : '要在村莊才能上架。', true); S.ask = { t: 'post' }; return paint(); }
    if (k === 'postok') { if (canTrade()) return doPost(); return; }
    if (k === 'cancel') return doCancel(Number(v));
    if (k === 'claim') return doClaim([Number(v)]);
    if (k === 'claimall') return doClaim(((S.mine && S.mine.deliveries) || []).map(function (d) { return d.id; }));
  }
  function bind(box) {
    var pg = box.querySelector('#afk-tr-page'); if (!pg) return;
    pg.addEventListener('click', function (ev) { var b = ev.target.closest('[data-tr]'); if (!b || b.disabled) return; ev.preventDefault(); click(b.getAttribute('data-tr'), b); });
    pg.addEventListener('change', function (ev) {
      var k = ev.target.getAttribute && ev.target.getAttribute('data-tr-in'); if (!k) return;
      if (k === 'cat' || k === 'sort') { S[k] = ev.target.value; S.page = 1; load(); }
      else if (k === 'pcat') { S.pcat = ev.target.value; paint(); }
      else if (k === 'price' || k === 'cnt') { if (k === 'price') S.price = ev.target.value; else if (S.sel) S.sel.cnt = ev.target.value; S.ask = null; paint(); }
    });
    pg.addEventListener('keydown', function (ev) {
      var k = ev.target.getAttribute && ev.target.getAttribute('data-tr-in'); if (ev.key !== 'Enter' || !k) return;
      if (k === 'q') { S.q = ev.target.value.trim(); S.page = 1; load(); }
      else if (k === 'pq') { S.pq = ev.target.value.trim(); paint(); }
      else if (k === 'price') { S.price = ev.target.value; paint(); }
    });
    pg.addEventListener('input', function (ev) { var k = ev.target.getAttribute && ev.target.getAttribute('data-tr-in'); if (k === 'q') S.q = ev.target.value.trim(); if (k === 'pq') S.pq = ev.target.value.trim(); if (k === 'price') S.price = ev.target.value; });
  }

  // 掛進潘朵拉黑市（afk-blooddia 的分頁列）
  (W.__afkMarketTabs = W.__afkMarketTabs || []).push({
    id: 'trade', label: '🏮 交易所',
    show: function () { var p = P(); return on() && !!p && !p.classicMode; },
    render: function (box) { css(); box.innerHTML = html(); bind(box); if (!S.loadedAt && !S.busy) load(); else if (Date.now() - S.loadedAt > 60000 && !S.busy) load(); }
  });
  W.__afkTrade.catOf = catOf; W.__afkTrade.cleanItem = cleanItem; W.__afkTrade.sync = sync; W.__afkTrade.load = load; W.__afkTrade.deliver = deliver;

  // 還原存檔／匯入角色後 24 小時不能交易
  var hookGate = function () {
    var G = W.LineageSaveGate; if (!G || G.__afkTradeHook) return;
    ['importRole', 'restoreFull'].forEach(function (k) {
      var o = G[k]; if (typeof o !== 'function') return;
      G[k] = function () { var r = o.apply(this, arguments); var mark = function (v) { if (v !== false) set(K_RESTORE, String(Date.now())); return v; }; return r && r.then ? r.then(mark) : mark(r); };
    });
    try { G.__afkTradeHook = true; } catch (e) {}
  };
  hookGate(); W.addEventListener('load', hookGate);
  W.__afkTrade.markRestore = function () { set(K_RESTORE, String(Date.now())); };
  // 進遊戲後如果有沒對完的帳，過一會兒自動對一次
  W.addEventListener('load', function () { setTimeout(function () { if (on() && api() && jr().length && P()) sync().catch(function () {}); }, 20000); });
  // 11-19：管理員發送的道具——進遊戲 25 秒後查一次、之後每 30 分鐘查一次，有新的就在系統訊息提醒
  var giftSeen = {};
  var giftCheck = function () {
    if (!on() || !api() || !P() || P().classicMode) return;
    sync().then(function () {
      var nw = ((S.mine && S.mine.deliveries) || []).filter(function (d) { return d.kind === 'gift' && !giftSeen[d.id]; });
      if (!nw.length) return;
      nw.forEach(function (d) { giftSeen[d.id] = 1; });
      try { logSys('<span class="text-amber-300 font-bold">🎁 管理員發送了 ' + nw.map(function (d) { return esc(giftText(d.payload)) + (d.payload.cnt > 1 ? ' ×' + fmt(d.payload.cnt) : ''); }).join('、') + '：到潘朵拉黑市「交易所 → 我的攤位」領取（要在村莊）。</span>'); } catch (e) {}
      paint();
    }).catch(function () {});
  };
  W.addEventListener('load', function () { setTimeout(giftCheck, 25000); setInterval(giftCheck, 30 * 60000); });
})();

}catch(e){try{console.error("[pack] afk-trade.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
