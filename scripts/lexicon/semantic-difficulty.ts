/**
 * LANG-13 · How hard a dictionary word is for a learner, judged by what it means.
 *
 * Frequency is not a level: a rare word can be plain (洗脸盆) and a frequent one demanding. So this looks at the
 * gloss of the reading the game uses (everyday use, abstraction, register, field, idiom, grammar, kind of name), at
 * how transparent the characters are, and only slightly at the measured character familiarity. About seven
 * thousand words were judged one by one (JUDGED, with a level); all others follow the rules and only get a group.
 *
 * All word and character lists here are my own judgement. No HSK list, frequency list or other source went in.
 */

// ── English ideas, from plain to demanding ────────────────────────────────────────────────────────────────

/**
 * English gloss words by how demanding the idea is for a learner, not by how rare the English word is.
 * A word in no list counts as a special term (UNKNOWN).
 */
const TIERS = [
  // 1 · everyday and concrete
  `
  father mother dad mom daddy mummy mum brother sister son daughter wife husband child children kid baby boy girl man woman men women people person friend uncle aunt grandfather grandmother grandpa grandma grandson granddaughter
  family parent parents home house room door window table chair bed desk lamp light kitchen toilet bathroom garden wall floor roof stairs eat drink cook food rice noodle noodles bread egg meat chicken fish beef pork duck vegetable
  vegetables fruit apple banana orange pear grape watermelon tomato potato cucumber carrot cabbage onion milk tea water coffee juice beer soup cake sugar salt candy chocolate ice breakfast lunch dinner supper meal snack hungry full
  thirsty delicious sweet sour spicy bitter salty bowl plate cup glass bottle spoon fork knife chopsticks head face eye eyes ear ears nose mouth tooth teeth hand hands foot feet leg legs arm arms hair body finger back stomach heart
  go come walk run sit stand sleep wake up down out in on off open close see look watch hear listen speak say talk tell ask answer read write study learn teach buy sell give take get put bring carry wash play sing dance swim jump
  fly drive ride wait meet help like love want need know think find use make do work rest live stay leave return enter begin start finish stop turn call telephone phone wear day night morning afternoon evening noon week month year
  today tomorrow yesterday now time hour minute o'clock birthday early late spring summer autumn winter hot cold warm cool weather rain snow wind sun moon star sky cloud big small large little long short tall high low new old young
  good bad right wrong many much few more less fast slow far near easy difficult hard beautiful pretty clean dirty happy sad tired busy ill sick fat thin red yellow blue green white black brown pink purple grey gray color colour one
  two three four five six seven eight nine ten hundred thousand zero first second third half number school teacher student class classroom lesson book pen pencil paper word homework exam test question picture letter name car bus
  train bicycle bike taxi plane airplane ship boat road street station airport ticket city shop store market supermarket hospital doctor money price cheap expensive dog cat bird horse cow pig sheep rabbit tiger lion elephant monkey
  bear mouse animal tree flower grass river sea lake mountain clothes shirt trousers pants skirt dress shoe shoes sock socks hat coat bag umbrella glasses ball football basketball tennis game sport sports music song film movie
  television tv computer we you he she they i my your his her our this that here there who what where when why how left front behind inside outside above under top bottom middle side china chinese english end best quick forward once
  female male fine bite burn bell quarter japanese wheat dirt kept brick cage twelve eighty seventy sixty sibling siblings auntie midday housewife daily seventh sixth fifth fourth eighth ninth tenth sunlight sunshine sunset sunrise
  bookcase lady gentleman yourself himself itself themselves myself fifteen sixteen eleven thirteen fourteen seventeen eighteen nineteen twenty thirty forty fifty ninety vehicle northwest northeast southwest southeast teapot
  everyday lay written alive fiance fiancee
  `,
  // 2 · home, travel, school, shopping, health
  `
  nephew niece cousin twin neighbor neighbour guest visitor stranger classmate schoolmate colleague boss waiter waitress nurse driver chef farmer worker policeman police soldier singer actor actress player athlete adult teenager
  couple married marry wedding elder eldest elderly wood wooden stone iron plastic gold silver cotton silk leather wool sofa pillow blanket quilt towel soap shampoo toothbrush toothpaste comb mirror razor tissue fridge refrigerator
  oven stove microwave pot pan kettle basin bucket broom trash rubbish garbage bin key lock candle clock carpet curtain drawer cupboard cabinet shelf bookshelf wardrobe bathtub shower tap faucet lift elevator balcony yard courtyard
  gate corridor apartment flat bedroom sitting living dining tent box basket suitcase luggage backpack wallet purse handbag dish sauce vinegar oil pepper garlic ginger bean beans tofu corn peanut nut dumpling dumplings bun steamed
  fried roast roasted boiled boil fry bake grill sausage ham bacon shrimp crab lobster lamb mutton cheese butter cream yogurt honey jam biscuit cookie dessert pudding pie sandwich hamburger pizza salad drinks beverage wine alcohol
  alcoholic liquor cocktail lemon peach strawberry cherry pineapple mango plum grapefruit coconut melon mushroom lettuce spinach celery pumpkin eggplant flour porridge pancake appetite taste flavor smell fragrant fresh raw ripe
  lunchtime bedtime midnight dawn dusk daytime weekend monday tuesday wednesday thursday friday saturday sunday holiday vacation festival anniversary calendar season date moment minutes seconds age neck shoulder chest waist knee
  elbow wrist ankle thumb toe skin bone blood tongue throat lip lips cheek chin forehead eyebrow eyelash beard tear tears sweat voice belly palm nail muscle brain fever cough headache toothache stomachache flu pain painful hurt ache
  medicine pill tablet injection wound injury illness disease patient dentist pharmacy clinic ambulance bandage dizzy vomit diarrhea allergy sneeze healthy health unwell windy rainy sunny cloudy fog storm thunder lightning
  temperature degree heat freeze frozen wet dry humid flood rainbow send receive borrow lend pay spend save count choose pick change exchange fix repair break fall drop push pull throw catch hold keep hang hide cut tie fold pack
  wrap fill pour mix stir cover build plant climb kick hit beat knock press touch lie lean bend shake nod wave smile laugh cry shout whisper kiss hug hurry follow pass cross move remove sweep wipe sew draw paint print copy record
  check show visit invite greet thank apologize forgive remember forget understand explain practice practise review repeat prepare plan decide try win lose join miss worry hope wish believe guess feel dream order cancel reserve
  travel tour trip journey queue park afraid scared angry anxious worried nervous excited surprised disappointed embarrassed bored lonely proud shy jealous satisfied pleased glad upset calm quiet noisy loud clever smart stupid
  foolish lazy diligent hardworking kind friendly polite rude honest brave careful careless serious funny cute lovely handsome ugly strong weak naughty lively popular famous rich poor lucky safe dangerous free empty heavy thick wide
  narrow deep shallow sharp soft smooth round square straight broken bright dark strange simple convenient comfortable interesting boring important useful ready same different similar other another whole single double extra enough
  page notebook dictionary textbook magazine newspaper map card photo photograph camera story diary blackboard chalk ruler eraser schoolbag library university college kindergarten semester term grade mark score sentence grammar
  vocabulary spelling pronunciation dictation composition maths mathematics history geography science physics chemistry art painting drawing language foreign translation restaurant cafe café bar hotel cinema theater theatre zoo
  museum bank post office bookstore bakery mall shopping customer cash coin receipt discount bill credit gift present toy doll subway metro underground railway bridge crossing corner traffic passenger seat motorcycle truck van
  platform highway driving parking petrol gas fuel gasoline wheel tire passport visa baggage flight tourist address direction east west south north northern southern eastern western nearby distance kilometer meter centimeter
  kilogram kilo gram liter weight height length size wolf fox deer snake frog turtle goose hen rooster bee butterfly ant mosquito spider panda squirrel bat owl eagle swan pigeon parrot dolphin whale shark puppy kitten pet tail wing
  feather leaf leaves root branch seed rose bamboo forest field farm hill beach island sand village town countryside world earth country jacket sweater jeans suit belt scarf glove gloves boots slippers sandals pajamas underwear
  uniform button pocket zipper ring necklace earring jewelry makeup lipstick perfume haircut badminton volleyball baseball race team match competition swimming running skating skiing chess guitar piano violin drum concert party
  cartoon program programme channel video internet online website email message mobile cellphone smartphone app screen keyboard printer password download numbers digit plus minus million pair piece bit sort type part thing things
  object place somewhere everywhere anywhere everyone everybody someone nobody nothing everything something anything always often sometimes usually never again already still soon later immediately together alone maybe perhaps really
  very too also only just almost appear beauty hall hole mail pitch pool tip golden sheet instant smoke cigarette rope mud dragon glue worse worst shine bath camp radio sticky pine lotus fellow whatever wonder though ago born drunk
  paid cart chat blow brush breath sight lost nice silly shade storage smoking boarding diving sail sailing hunting feeding straw brake tile honeymoon fur sleeve sleeves collar bench stool chestnut soy soybean sesame syrup jelly
  custard dough pastry stew cauliflower broccoli lime tangerine pomegranate apricot lychee snail donkey crow sparrow beetle crocodile kangaroo giraffe zebra dinosaur dinosaurs calf goat sunflower lily chrysanthemum willow cactus
  pinyin mandarin cantonese korean french german russian italian spanish european american asian taiwanese shanghai beijing hong kong taiwan korea japan germany england britain america russia singapore paris ceiling ladder closet
  cottage hut tower doorway staircase handkerchief swimsuit helmet sunglasses laundry detergent lotion sponge mop scissors stapler hammer screwdriver flashlight lighter matchbox bookshop bookmark whiteboard sticker badge kite
  balloon slide dice poker tasty juicy crispy oily barbecue cheesecake croissant doughnut popcorn popsicle chips cracker chewing gum soda milkshake smoothie champagne whisky vodka brandy cola menu canteen mug jug jar tablespoon
  teaspoon sleepy asleep awake yawn nap dreaming sore runny bleeding bruise backwards upstairs downstairs indoors outdoors indoor outdoor seaside roadside downtown crossroads sidewalk pavement motorbike scooter minibus tram
  helicopter runway gateway arrival carriage cabin driver's cheerful cheer merry delighted sweetheart darling dear kindness joking giggle laughter smiling greetings hello goodbye bye sorry thanks welcome please yes ok okay hillside
  needle temple soil landlord mask powder mountainous riverside riverbank thread tailor carrots seats stall tidy fishing fisherman lakeside knit mend goodnight fairy ghost hero princess god gods lying silkworm beggar brass shiny gay
  steak pasta curry met beaten sent brought eaten fallen hop bra panties underpants stockings nightgown pillowcase toothpick napkin chopstick mooncake wonton congee beancurd hotpot kebab sushi spaghetti macaroni yoghurt bagel muffin
  tart waffle marshmallow lollipop omelet broth starfruit durian kiwi raspberry blueberry cranberry papaya guava radish leek scallion onions taro asparagus zucchini tomatoes potatoes penguin koala hippo hippopotamus rhinoceros
  gorilla ape camel ram bull piglet duckling peacock turkey ostrich woodpecker cuckoo seagull hedgehog hamster ferret otter beaver raccoon dragonfly ladybug grasshopper firefly caterpillar cockroach flea earthworm centipede scorpion
  stair footpath doorbell doorknob windowsill bathmat bookend headphones earphones headphone earphone loudspeaker microphone projector calculator starry mountaintop riverbed sleepyhead nightlife teatime
  `,
  // 3 · work, society, feelings, plain abstract ideas
  `
  adolescent youth boyfriend girlfriend lover bride groom bridegroom fiancé fiancée stepfather stepmother widow orphan descendant ancestor relative relatives generation host hostess roommate owner tenant client manager secretary
  assistant engineer lawyer judge journalist reporter editor writer author poet artist painter musician dancer director photographer designer programmer scientist expert professor headmaster principal graduate undergraduate
  researcher technician electrician plumber carpenter barber hairdresser cleaner guard pilot captain sailor hunter businessman merchant salesman salesperson shopkeeper accountant clerk translator interpreter volunteer candidate
  leader president mayor minister king queen prince emperor citizen resident immigrant foreigner thief robber criminal victim witness prisoner fan audience spectator consumer user member group crowd organization organisation company
  factory department committee association club community society job career profession professional salary wage bonus income expense expenses cost fee tax rent loan debt deposit budget profit loss account savings interest insurance
  contract sign signature agreement business trade deal goods product products production produce manufacture quality quantity amount brand sale sales advertisement advertising promotion service warranty refund delivery express
  package parcel stamp envelope interview resume application apply employ hire fire dismiss resign retire retirement overtime shift training staff employee employer meeting conference report document file form certificate license
  licence permit id identity education course major subject lecture seminar tutor scholarship diploma graduation research experiment laboratory knowledge skill ability talent intelligence memory attention concentration marriage
  divorce engagement relationship relations friendship affection romance romantic affair dating breakup pregnant pregnancy birth childhood lifetime life lives death die dead funeral emotion feeling feelings mood happiness joy sorrow
  sadness grief anger fear anxiety pressure stress confidence courage patience pride shame regret sympathy gratitude trust doubt suspicion curiosity enthusiasm hatred hate envy surprise disappointment loneliness satisfaction hobby
  habit personality character temper attitude behavior behaviour manner manners custom customs tradition traditional culture cultural opinion idea view reason cause result effect influence problem solution method way means condition
  situation circumstances state example purpose goal aim target choice decision suggestion advice proposal disagreement argument quarrel fight dispute conflict criticism criticize praise blame complaint complain promise truth fact
  secret rumor news information detail difference similarity comparison advantage disadvantage benefit harm risk danger safety security accident emergency crisis disaster chance opportunity success successful failure progress
  improvement improve development develop growth grow increase decrease reduce raise add rise reach achieve achievement effort attempt challenge difficulty experience experienced process step stage level standard average rate
  percent percentage range limit agree refuse reject accept admit deny allow forbid prohibit persuade convince encourage support oppose protect attack defend avoid prevent escape control manage organize arrange arrangement compare
  discuss discussion debate describe description expression mention introduce introduction recommend announce declare publish publication broadcast communicate communication contact connect connection inform notice warn warning
  remind request demand require requirement expect expectation predict imagine imagination consider realize recognize distinguish observe discover discovery search seek investigate investigation examine examination inspect
  inspection analyze analysis calculate calculation measure estimate solve handle treat treatment cure recover recovery operate operation perform performance act action activity participate participation attend attendance compete
  succeed fail lack waste collect collection gather gathering supply provide offer replace separate divide combine unite include contain belong depend rely respect care concern serve satisfy enjoy appreciate admire ignore disturb
  bother interrupt delay postpone continue maintain damage destroy ruin injure kill murder steal rob cheat deceive trick punish punishment arrest crime illegal legal law rule rules regulation rights duty responsibility obligation
  freedom equal equality fair unfair justice technology technological machine equipment device tool instrument engine motor battery electricity electric electrical electronic electronics digital software hardware data network system
  signal robot satellite laptop charge charger plug switch wire cable pipe tube pump environment environmental pollution climate nature natural energy resource resources recycle earthquake typhoon drought volcano desert ocean coast
  valley cave cliff waterfall stream pond planet space universe air atmosphere oxygen liquid solid metal steel copper coal petroleum war peace army military weapon gun bomb bullet enemy battle victory defeat navy government politics
  political policy election vote democratic democracy nation national international global capital province county district region area territory border boundary local public private official exercise fitness gym yoga marathon
  stadium champion championship coach referee medal prize award final olympic olympics tournament league hiking climbing camping cycling boxing wrestling golf documentary series episode drama comedy tragedy opera ballet orchestra
  melody rhythm lyrics poem poetry novel fiction literature plot scene costume exhibition gallery sculpture statue photography design fashion style pattern decoration decorate diet nutrition vitamin protein calorie vegetarian recipe
  cooking ingredient seasoning flavour cuisine buffet feast banquet takeaway leftover surgery infection virus bacteria cancer diabetes symptom therapy vaccine vaccination hygiene insomnia snore wrinkle pimple normal ordinary common
  general special particular typical usual unusual rare unique obvious clear unclear exact accurate correct incorrect true false real fake genuine original main basic necessary unnecessary possible impossible certain uncertain
  probable likely suitable appropriate proper reasonable unreasonable logical practical effective useless efficient complete incomplete perfect excellent outstanding wonderful terrible awful horrible ridiculous amazing incredible
  attractive elegant graceful fashionable modern ancient historical contemporary current recent previous former latter next following last finally temporary permanent sudden suddenly gradual gradually rapid quickly slowly smoothly
  regular irregular frequent frequently occasional rarely seldom constantly active passive positive negative optimistic pessimistic impatient generous selfish stubborn strict gentle enthusiastic indifferent humorous modest arrogant
  confident independent dependent mature childish innocent naive cruel violent greedy cunning loyal faithful sincere humble cautious reckless responsible reliable sensitive energetic talkative silent mysterious mystery awkward
  clumsy skilled skillful skilful capable talented wise shape line circle triangle point dot edge surface center centre layer row column pile bunch bundle set list chart diagram graph several various plenty numerous enormous huge
  tiny giant vast slight maximum minimum total sum entire towards through across along around between among during before after since until while although because therefore however if unless besides otherwise instead despite
  according about except without within great sound mind land past social ground case court human sex speech rock spot unit board stock medical known speed roll title sexual net share payment chain thought fit slip task angle blind
  else hidden role matter matters abandon distant defense note beyond worth cloth movement central prime chemical flesh noise carbon location pleasure cast clothing related fun broad musical facial edible guy seen artificial pace
  frequency reply sure opposite purchase pleasant sink arrow aside project background argue paste protection insect ahead throughout importance hook greater tape attract drag consisting tight absolute heavenly unknown burial
  employment crazy burning awesome ever arrive universal junior compact dig academic depth ray division deaf shadow access entry rubber actual tough built indicator stiff blank continuous oxide breathe spotted abundant hunger breeze
  circular grace convenience attendant pose firewood theatrical grown blessed whether secondary behave caught intelligent mechanical spoken chop additional explanation helpless youthful scientific landing dump admission experimental
  gambling oval regional sold population thus backward coverage detector disposable elementary neighborhood century eyesight blindness birthplace hometown teammate newcomer beginner amateur rookie newborn toddler bachelor newlywed
  twins celebrity traveler traveller backpacker commuter coupon voucher tag label packaging container cardboard mailbox postcard zip postal retail booth cashier rental workplace workday intern internship resignation layoff quiz
  tuition campus dormitory alumni enrollment preschool vocational username login log upload click screenshot wireless wifi bluetooth webpage browser inbox spam folder font scan delete audio livestream streaming podcast blog blogger
  emoji selfie hashtag follower console offline server chip gadget touchscreen drizzle downpour hurricane tornado snowstorm blizzard hail frost haze smog humidity gale daylight moonlight starlight nerve acne freckle swelling itch
  sunburn blister inflammation asthma checkup ointment painkiller capsule syringe wheelchair rehabilitation childbirth abortion miscarriage midwife breastfeeding diaper overweight underweight semifinal gymnastics judo karate
  taekwondo fencing archery sprint surfing skateboard snowboard sledge sled dumbbell treadmill soccer rugby cricket hockey billiards bowling screenplay animation comic comics manga sitcom premiere applause encore band drummer
  guitarist pianist violinist choir chorus album soundtrack flute saxophone harmonica harp cello circus magician clown tripod watercolor canvas pottery ceramics porcelain knitting sewing gardener gardening lawn hedge fence
  greenhouse seedling seedlings vineyard poultry dairy farmland tractor recycling sewage emissions wildlife endangered rainforest wetland glacier iceberg tsunami landslide avalanche coastal bay fountain dam harbour dock pier
  lighthouse seashell coral reef seafood oyster clam mussel squid octopus prawn salmon tuna carp eel politely gladly kindly patiently honestly frankly bravely calmly cautiously anxiously nervously accidentally coincidentally
  intentionally fortunately luckily obviously clearly possibly probably nearly approximately exactly precisely roughly youngster boyish girlish picky moody grumpy bossy nosy lazybones cheater troublemaker busybody sharing helpful
  homeless jobless childless countless painless tasteless colorless odorless reunion housewarming grandparents godfather godmother web webs pagoda palace castle heroic peasant hardship schedule flag flame ash ashes suburb suburbs
  infant surgeon jade chairman staple string tank telegram theft torch troops tunnel warehouse weigh whistle wink yacht virgin tibetan cap fool doing mean saw shot crack mine mining bush cone blend breast butt chili sucker lump rat
  cattle peas pea kernel yam chick violet crater eyelid fawn vowel consonant verb pronoun adjective adverb particle altitude latitude ski dvd disc shave shady freight fundraising fundraiser competitor adventurer adventure explorer
  hijack hijacking stiffen foggy crutch crutches stretcher nailclipper kowtow archer shooter marksman lame mammal mammals amphibian predator carnivore herbivore venomous tuberculosis hepatitis malaria dementia epilepsy leukemia
  constipation indigestion heartburn migraine arthritis anemia hypertension tumour phlegm pee poop dandruff baldness sideburns dimple eyelids nostril armpit shin heel buttocks navel earlobe jaw gums eyeball rib ribs brassiere
  earrings bracelet hairpin hairband headscarf shawl cardigan hoodie overcoat raincoat windbreaker pantyhose leggings apron bathrobe slipper sneaker sneakers sandal briefcase plumbing stovetop cooker thermos corkscrew grater peeler
  whisk ladle cutlery tableware crockery toaster blender juicer dishwasher freezer dehumidifier humidifier heater radiator chandelier lampshade mattress bedding bedsheet duvet cradle crib stroller pram pacifier crosswalk flyover
  overpass underpass tollbooth expressway garage windshield headlight accelerator clutch seatbelt bumper horn firetruck lorry trailer sedan limousine rickshaw cubicle photocopier photocopy paperclip ballpoint crayon marker
  highlighter sellotape protractor excerpt heading headline caption footnote bibliography encyclopedia singular suffix abbreviation antonym homophone uninhabited deserted leafy snowy rocky sandy grassy slippery bumpy flirting
  sweethearts lovesick heartbreak soulmate matchmaking newlyweds vegan gluten takeout lunchbox picnic brunch appetizer entree refill glimmer shimmering babysitter nanny caretaker housekeeper butler caregiver smoker nonsmoker drinker
  drunkard gambler loner bookworm glutton workaholic nerd geek playboy tomboy
  `,
  // 4 · general abstract vocabulary
  `
  abstract abroad absent absence absorb abuse accumulate accompany accomplish accordingly accuse accustom accustomed acquaintance acquire adapt adjust adjustment administration administrative adopt adoption advance advanced advocate
  affairs affect afford agency agent agriculture agricultural aid alarm alert alliance ally alternate alternative alternately ambition ambitious ample amuse annual anticipate apparent appeal appearance applaud appoint appointment
  approach approve approval architecture architect arrogance article aspect assemble assembly assess assessment assign assignment assume assumption attach attachment authority authorize automatic available aware awareness await
  balance ban bankrupt bankruptcy bargain barrier base basis beg behalf bet betray bid biological biology bind bless blessing block bloom boast bold bond brief brilliant bully burden bureau burst bury bystander campaign capacity
  capture catalog category categories cease celebrate celebration ceremony certify characteristic charity charm charming chief civil civilization claim clarify classic classical classify clue coincidence collapse colony comfort
  command comment commerce commercial commission commit commitment communist companion compensate compensation competent competitive compile complex complicated component compose compromise compulsory conceal concentrate concept
  conclude conclusion concrete condemn conduct confess confession confidential confirm confirmation confront confuse confused confusion congratulate congratulations conscience conscious consciousness consensus consent consequence
  conservative considerable consideration considerate consistent constant constitution construct construction consult consultation consume consumption content contest context contradiction contradict contrary contrast contribute
  contribution controversy convention conversation convert convey cooperate cooperation coordinate cope core corporate corporation correspond corrupt corruption council courtesy craft create creation creative creativity creature
  critical crucial crowded crush cultivate curriculum curve deadline decent decline deepen defect define definite definition deliberate deliberately delicate delight deliver demonstrate demonstration depart departure depressed
  depression deprive derive descend desire desperate despair despise destination destiny destruction detect detective determination determine determined devote dialogue dialog digest dignity dilemma diplomat diplomatic diplomacy
  direct disability disabled disagree disappear discipline disclose discourage discrimination disguise disgust dishonest disorder disorderly disperse display dispose dissatisfied distinct distinction distort distribute distribution
  disturbance diverse diversity dodge domestic dominate donate donation draft drain dread drift due dull durable dust dwell dynamic eager eagerly earn economic economical economics economy ecology ecological edition efficiency
  elaborate elect element eliminate embarrass embrace emerge emergence emission emotional emphasis emphasize empire enable encounter endanger endure endurance enforce enhance enlarge enroll enrol ensure enterprise entertain
  entertainment entrance equip era errand error essay essence essential establish establishment eternal ethics ethnic evaluate evaluation event eventually evidence evident evil evolution evolve exaggerate exaggeration exceed
  exception exceptional excess excessive excite excitement exclude exclusive excuse execute executive exert exhaust exhausted exhibit exist existence exit expand expansion expel explode explosion exploit explore export expose
  exposure extend extension extensive extent external extinct extinguish extract extraordinary extreme extremely facility facilities factor faith fame familiar fancy fatal fate fatigue fault favor favorable favorite feature fierce
  figure finance financial firm flatter flexible float flourish flourishing flow fluent focus fond force forecast forge formal formula fortune fortunate foundation found founder fragile framework frank fraud frontier frustrated
  frustration fulfill fulfil function functional fund fundamental funds furious furniture future gain gap gaze genius gesture glance glory glorious gossip grant grasp grateful greed greeting grievance guarantee guidance guide guilt
  guilty handy happen harass harmony harmonious harmful harsh harvest haste hasty hazard headquarters heritage hesitate hesitation hint historic holy homeland homesick honor honour hopeful hopeless horizon hospitable hospitality
  hostile household housing humanity humiliate humiliation humor humour hypothesis ideal identify identical ideology idle ignorance ignorant illusion illustrate image imaginary imitate imitation immediate immense immoral impact
  imperial implement imply import impose impress impression impressive improper impulse impulsive incident incline independence index indicate indication indifference indirect individual industrial industry inevitable inferior
  inflation influential informal inherit inheritance initial initiative inner innovation inquire inquiry insight insist inspire inspiration install installment instance instinct institute institution instruct instruction insult
  intellectual intend intense intensive intention interact interfere interference interior internal interpret interpretation intervene intervention intimate invade invasion invent invention invest investment invisible invitation
  involve isolate isolated issue item joint joke judgement judgment justify keen labor labour lag lane launch lawsuit layout lead leading leadership leak leap lease legend legendary leisure leisurely lessen liberal liberate
  liberation limitation link literal literary load loose loosen loyalty luck luxury luxurious magic magnificent maintenance majority management mankind manual margin marine mass master material meaning meaningful meanwhile mechanism
  media medium mental mentality mercy merge merit mess mineral minor minority miracle miserable misery misfortune mislead mission mistake misunderstand misunderstanding mobilize mode model moderate modify momentum monopoly monster
  moral morality motion motive motivation motto multiple mutual namely native neat neglect negotiate negotiation neutral nominate norm notion nowadays nuclear nuisance obey obedient objective obscure observation observer obstacle
  obstruct obtain occasion occupation occupy occur odd offend offense omit openly operator opponent oppress oppression option oral orderly organ origin originally ornament outcome outline outlook output outward overall overcome
  overlook overseas overtake overthrow overwhelm owe panic parade parallel partial participant partner passion passionate passage passing patent path patriotic pause peaceful peculiar peer penalty perceive perception period
  permission persist persistent persistence personal personnel perspective pessimism phenomenon philosophy phrase physical pioneer pity plea pledge plunder poison poisonous polish poll portrait portray position possess possession
  potential poverty power powerful pray prayer precaution precede precious precise prefer preference prejudice premier prescription presence presentation preserve preservation prestige pretend prevail priceless primary primitive
  principle priority prison privacy privilege procedure proceed proclaim prominent promising promote prompt proof propaganda property proportion prospect prosper prosperity prosperous protest prove provoke psychological psychology
  publicity publicly publicize pure pursue pursuit puzzle puzzled qualification qualified qualify quit quote quota racial radical rage raid random rank ranking rational react reaction realistic reality realm rear rebel rebuke recall
  reception recession recite recognition reconcile reconciliation reconstruct recruit recruitment refine reflect reflection reform refresh refugee refusal refute regard regarding regardless register registration regulate reign relax
  relaxed release relevant relief relieve religion religious reluctant remain remark remarkable remedy remote renew renovate renowned reputation rescue resemble resent resentment reserved resist resistance resolute resolutely
  resolution resolve respective respectively respond response restore restoration restrain restraint restrict restriction retain retreat reveal revenge revenue reverse revise revive revolution revolutionary reward ridicule rigid
  riot ritual rival rotate rough route routine royal rush ruthless sacred sacrifice safeguard sake sample sanction sarcastic scale scandal scarce scare scatter scattered scenery scheme scholar scholarly scold scope scorn sector
  secure seize select selection self selfless senior sense sensible sensation separation sequence session settle settlement severe shabby shelter shock shortage shortcoming shrink significance significant silence silently sincerity
  site skip slave slavery slogan sneer soar sole solemn solidarity solitary sophisticated soul source sovereignty span spare specialist specialize specialized specific specify spirit spiritual split spoil sponsor spontaneous spread
  stable stability stagnant stare startle starve statement statistics status steady steep stern stick stimulate strategic strategy strength strengthen stretch strike striking strive stroll structure struggle stuck stupidity subdue
  subjective submit subsidy subsidize substance substitute subtle suffer suffering sufficient suicide summarize summary summit superb superficial superior superiority superstition superstitious supervise supervision supplement
  suppress supreme surpass surplus surrender surround surrounding surroundings survey survive survival suspect suspend suspicious sustain swallow swear symbol symbolic symbolize sympathetic sympathize synthetic systematic tackle
  tactics tame tease technical technique tedious tempt temptation tendency tender tense tension terrify terror testify testimony text theme theoretical theory thorough thoroughly thoughtful threat threaten thrift thrifty thrill
  thrive timely timid tolerance tolerant tolerate toll tone topic torture toxic trace track trail trait traitor transfer transform transformation transition translate transmit transparent transplant transport transportation trap
  tremble trend trial tribe trifle triumph trivial troublesome turmoil tyranny ultimate ultimately unable unavoidable unbearable unconditional unconscious undergo undermine understanding undertake undoubtedly uneasy unemployed
  unemployment unexpected unexpectedly unforgettable unfortunate unfortunately unhappy unify unification union unity unlimited unprecedented unreliable unstable unwilling update upgrade uphold urban urge urgent urgently usage utmost
  utter vacant vague vain valid valuable value vanish variety vary venture version veteran viable vice vicious vigorous vigorously violate violation violence virtual virtue visible vision visual vital vivid vividly voluntary vulgar
  vulnerable wander weaken weakness wealth wealthy weary welfare widespread willing wisdom withdraw withstand worship worthless worthwhile worthy yield zeal zone trouble troubles annoying annoyed annoy unpleasant ease easily earnest
  earnestly elsewhere everlasting merely simply barely hardly completely totally absolutely entirely fully partly mainly mostly especially particularly specially generally basically actually indeed certainly definitely naturally
  directly personally secretly quietly happily angrily sadly loudly closely tightly firmly deeply highly widely greatly severely seriously carefully repeatedly successively forever cycle anti drug fiber engage vertical atomic gear
  gang crash aircraft fist disk bound acute shut rail slab tune cell gland formation defensive sacrificial upside input execution monitor drugs mad dimensional gasp chatter slang compass radioactive robin dental scoop deserve dare
  dash transit flip fuss stuffed lever insignificant inexperienced sounding assistance arithmetic drown artistic summon magical acknowledge capability genetic hunt reduction luxuriant pneumatic spell crooked absurd noun honorable
  unhurried conspire crew celestial afar domain addition punch remainder assist choke spill courageous dripping dramatic none setback representative associate abdomen abnormal conventional further bourgeois stuff rocks adhesive bail
  highlight sack stolen seasonal straighten dire stray aerial ferocious mere socket ownership aloof enchanting hormone advise knowledgeable yell boot atmospheric grip fantasy relation awe fling mixture blush rub gamble ion echo prop
  alike footprint sighted distracted measurement limb paradise chapter donor outmoded satisfactory censure propriety halfway perfection grid cleavage skinny poetic comfortably pleases reckon preparation etiquette accent communal
  lodge chill attire investigator biography electron plentiful expenditure module bilateral scorching slice exterior rocket unfinished attraction embarrassment beloved bashful heal lookout geometric thrown numerical blink somewhat
  cubic upward aloud impractical inseparable beneath duration combat confrontation activist scenic replacement residential originate arduous offset dazed faraway ceremonial radiance colorful battlefield combination beneficial
  creator stunning movable cooperative simplified enlightenment moist adversity percussion format affectionate extinction educational lifestyle shortcut led chase dissident lexical belief inflexible mastery forbidden needless
  presentable waterproof congress multiply disarray increasingly backup dominant civilian correction detection thirst joyous conspicuous partition mathematical deck compartment advertise declaration parental accommodating intensity
  defenses continental projection driven decorative instantly opportune differ inconvenience concede differentiate chosen distributor admiration figurine warmth fearful festive generic abandoned honesty grounds supervisor
  announcement profitable deceitful accusation accomplishments kingdom crawl opposition amusement obliged agreeable respectable accusations catastrophe handwriting loop abundance flaky enthusiast gender awaken dreadful sustainable
  unwavering cheerfully heartbroken dependable broaden circuit insulated bulldozer excavator truckload pipeline citizenship jury jail parole murderer robbery burglary kidnapping fingerprint handcuffs deflation banknote shareholder
  dividend entrepreneur startup merger acquisition franchise dealership consulate sanctions novelist playwright publisher columnist critic autobiography fable spacecraft astronaut atom gene fossil astronomy algebra geometry church
  pope bible heaven hell angel psychologist therapist counseling trauma phobia willpower mindset empathy chamber ratio forth felt divination acupuncture calcium devotion disastrous oblique candid auxiliary majestic metropolitan
  anesthesia analogy philosophical thatched pharmacist amiable burnt analytic decomposition tract paragraph erase digestive intravenous scrub harmonic pop bout gauge medicinal ribbon multitude consolation persuasion consummate
  annoyance compatibility compressor counterclaim lava magma unidirectional recline incubate containment ammunition macroeconomic microeconomic amortization policyholder insurer claims adherent advisor consultant consultancy
  ecotourism tranquilizer sedative antioxidant preservative additive insecticide disinfectant steroid placebo dosage overdose heterosexual homosexual homosexuality heterosexuality feminist feminism racism racist extremist radicalism
  narcissism narcissistic paranoid paranoia schizophrenic autistic autism introverted extroverted introvert extrovert hangover wrinkled shortsighted nearsighted farsighted myopia astigmatism glaucoma cataract antidepressant autopsy
  postmortem slaughterhouse unquestionable credulous untiring unremitting coagulate clot baton dribble goalkeeper striker midfielder offside scoreboard playoff knockout quarterfinal runner sprinter gymnast wrestler swimmer skier
  cyclist glucose cholesterol carbohydrate carbohydrates magnesium sodium potassium nitrogen helium ozone methane ammonia chlorine bacterial antibody antigen pathogen pandemic hydroelectric geothermal reactor renewable powerplant
  database algorithm encryption firewall router modem bandwidth interface cursor icon toolbar desktop directory bitmap pixel aerospace spaceship spacesuit meteorite comet asteroid observatory tectonic seismic epicenter aftershock
  sedimentary groundwater aquifer delta estuary archipelago equator hemisphere tropics subtropical temperate arctic antarctic monsoon rectangle rectangular triangular spherical pyramid hexagon pentagon polygon perpendicular diagonal
  numerator denominator integer multiplication subtraction quotient median negotiator mediator spokeswoman whistleblower renovation remodel refurbish makeover stagehand backstage spotlight podium rostrum impulsively recklessness
  decisiveness packed quietness hustle breathless motionless sleepless aimless belongings valuables souvenirs keepsake heirloom gratuity kickback stipend reimbursement petal sap
  `,
  // 5 · demanding, formal or special vocabulary
  `
  abbot abdicate abide abolish abrupt abstain abyss accessory accomplice accordance accumulation acid acoustic acre acrobat acrobatics addict addiction adhere adjacent admonish adorn advent adversary adverse aesthetic affiliate
  affiliated affluent aggression aggressive agile agitate agitated ailment alienate alkali allegiance allocate allocation allot alloy allowance allude allusion alter altar ambassador ambiguous ambush amend amendment amid amnesty
  amplify ancestral anchor anecdote angular annex annihilate annotate annotation anonymous antagonism antagonistic antenna anthem anthology antibiotic antidote antique apprentice aptitude arbitrary arbitration arc arena aristocrat
  armor armour armed array arrears arrogantly arsenal artery articulate artillery ascend ascertain ashamed aspiration assassin assassinate assault assert asset assets astonish astonished astringent astute asylum atone attain
  attorney auction audit auspicious austere authentic autonomous autonomy avenge avert axis axle backbone bait bald ballad ballot bandit banish banishment banner barbarian barbaric bare bark barley barn barracks barrel barren
  bastion battalion bead beak beam behold belittle benevolent benevolence bequeath bestow bewildered bewitch bias blade bland blaze bleak blockade bloodshed blunder blunt blur blurred boisterous bolt boom boost booty botanical
  bountiful bow boycott brazen breach breed breeding bribe bribery brink brisk brittle broker bronze brood brothel brutal bubble bud buddhist buddha buddhism bulge bulk bulletin bump bureaucracy bureaucratic burglar bustling butcher
  byproduct cadre calamity calligraphy canal canon canopy capitalism capitalist caravan cargo carve carving casualty casualties casual cater cavalry cavity cemetery censor censorship census cessation chant chaos chaotic chariot
  chaste chastity cherish chronic circulate circulation circumference circumstance cite clan clash classification clause clay clergy cling cluster coalition coarse coax code coffin cohesion coil coincide collaborate collaboration
  collective collide collision colloquial colonial combustion commemorate commemorative commence commend commentary commodity commodities communism compassion compassionate compatible compel competence complacent complement
  complementary compliance comply composed composite compound comprehend comprehensive compress comrade concession concise concubine concurrently confer confine confiscate conform confucian congestion conjecture conquer conquest
  conscientious conscientiously consecutive conserve consolidate conspiracy constellation constituent constitute constrain contagious contaminate contamination contemplate contempt contemptuous contend contention contingent
  contraband convene converge converse convict conviction copious cordial cordially corps corpse correlate correspondence corrosion corrode cosmetic cosmetics cosmic counsel counter counterfeit counterpart coup courier courteous
  covet coward cowardly crafty cramp crane crave crest crevice cripple crisp criterion criteria crop crops crown crude crust crystal cube cultivated cumbersome cumulative curb currency curse custody customary cylinder cynical damp
  daring dazzle dazzling deadlock dean dearth debris debut decay decease deceased decentralize decimal decisive decree decrepit dedicate dedication deduct deduce deed deem default defection defective defer deference deficiency
  deficit defile deflect deform degenerate degrade deity dejected delegate delegation deluge delusion demobilize demolish demon demoralize denomination denounce dense density depict deplete deplorable deploy deployment depose depot
  depreciate deputy derail descent designate desolate despicable destined destitute detached detachment detain detention deter deteriorate deterioration detest detour devalue devastate deviate deviation devil devious devoid devout
  dexterous diagnosis diagnose diameter dictate dictator dictatorship diffuse dike dilapidated dilute dim diminish dine directive disadvantaged disarm disassemble disband discard discern discharge disciple discord discreet
  discrepancy disgrace disgraceful disintegrate disloyal dismal dismantle dismount disobey dispatch dispel displace disposition disregard disrupt disseminate dissent dissipate dissolve dissuade distill distress distressed ditch
  diverge diversify diversion divert divine divinity dizziness docile doctrine dogma dominance dormant dose dowry drastic drill drowsy dual dubious duel dung dusty dwelling dwindle dye dynasty dynastic earnestness eccentric eclipse
  edict edify edit editorial elastic elapse elated elicit elite eloquent eloquence emancipate embankment embargo embark embassy embezzle emblem embody embroidery embryo emigrate eminent emit empress emulate encircle enclose encroach
  endorse endow endowment endless enlighten enlist enmity enrage enrich enslave entangle entangled entice entrust envoy epidemic epitaph epoch equation equilibrium equivalent eradicate erect erode erosion erratic erroneous erudite
  erupt eruption escalate escort espionage esteem estate estrange evacuate evade evaporate evasive ewe exalted excavate excavation excel exchequer excrement excursion exempt exemption exhort exile exotic expedient expedition expend
  expire explicit explosive exquisite extort extortion extol extradite extravagant extrinsic exuberant exult fabric fabricate facet facilitate faction fad fade faint fallacy famine fanatic fanatical fare farewell farfetched
  fascinate fasten fathom feasible feat federal federation feeble feign ferment fermentation ferry fertile fertility fertilizer fervent feud feudal fickle fidelity fiery filial filter filthy firearm firearms firecracker firecrackers
  firepower fiscal fission fissure flash flaw flawless flee fleet fleeting flexibility flimsy flirt flock fluctuate fluctuation fluid flush flutter foam foe foil foliage folk folklore footstep foothold forage forcibly foremost
  foresee foresight forfeit formidable forsake forthright fortify fortress forum foster foul fraction fracture fragment fragrance frail frame frantic frenzy friction frightened frigid fringe frivolous frontal frown frugal fruitful
  fruitless fugitive fume funnel furnace fuse fusion fussy futile galaxy gallop garment garrison gem genealogy generate generator genre gentry germ germinate gigantic glamorous glare gleam glimpse glitter gloomy glossary glossy
  gluttonous gluttony gnaw gong gorge gorgeous govern governor grain granary grand grandeur graphic grassland grave gravel gravity graze grease greasy grieve grim grin groan groove grope grotesque grudge guerrilla guild guise gully
  gunpowder gust habitat halo halt hamlet hamper handicap handicraft haphazard haphazardly harbor hardships harness hatch haughty haul haunt haven hearsay heed hegemony heir herald herb herbal herd hereditary heresy hermit heroine
  hibernate hideous hierarchy highland hinder hindrance hinge hoard hoarse hoist hollow homage homogeneous hoof horde horizontal hostage hover howl hub hull humane humanitarian humiliating hurdle hurl hybrid hydrogen hydraulic hymn
  hypocrisy hypocrite hypocritical hysteria idealism identification idiom idiot idol ignite illegitimate illiterate illiteracy illuminate illusory immature immaterial immigration imminent immobile immoderate immortal immortality
  immune immunity impair impart impartial impassable impeach impede impending imperative imperialism imperialist impersonate impetus impetuous implicate implicit impoverished imprison imprisonment improvise impure inaccurate
  inadequate inappropriate incense incentive incessant incessantly incidental inclination inclusive incompatible incompetent inconspicuous inconstant inconvenient incorporate incurable indebted indecisive indefinite indemnity
  indigenous indignant indignation indiscriminate indiscriminately indispensable indistinct induce induction indulge indulgent industrious ineffective inert inertia inexhaustible infamous infantry infect infectious infer inferiority
  infiltrate infinite inflate inflict infringe infringement infrastructure infuriate ingenious ingenuity ingratiate inhabit inhabitant inherent inhibit inject injustice inland inlay innate innumerable inscription insane insert
  insidious insipid insolent insolvent instantaneous instigate instill insufficient insulate insulation insurmountable insurrection intact intake integral integrate integrated integration integrity intellect intelligible intercept
  interchange intercourse interim interlude intermediate intermittent interrogate interrogation intersect intersection interval intestine intestines intimacy intimidate intricate intrigue intrinsic intrude intruder intuition
  intuitive invalid invaluable inventory inverse invert investor invigorate invincible invoice irony ironic irrational irregularity irrelevant irresistible irresponsible irrigate irrigation irritable irritate irritated isolation
  jeer jewel jealousy jerk jolt journalism jubilant judicial judiciary junction jungle jurisdiction juvenile kidnap kidney kin kinship knack kneel knight knot kindhearted lament landmark landscape languid lantern larva laser lash
  latent lateral laud laughingstock lavish lawful lax leaflet leapfrog ledger legacy legion legislation legislative legislature legitimate lenient leniency lens lethal lethargic levy liability liable liaison liar libel lick lid limp
  linear linen linger linguistic linguistics liver livestock livelihood loathe lobby locality locomotive lofty logic logistics longevity longitude lonesome loom loophole loot lottery loyalist lubricant lucid lullaby lunar lung lungs
  lure lurk lush lust luster machinery maestro magistrate magnanimous magnet magnetic magnitude mahjong maid mainland mainstay mainstream malicious malice malign malnutrition manifest manifestation manifesto manipulate manor mansion
  manure manuscript maple marble march maritime marrow marsh martial martyr marvel marvelous masculine massacre massage mastermind masterpiece mat matchmaker maternal matrix maxim meager meagre meander meddle mediate mediation
  medieval mediocre meditate meditation meek melancholy mellow melt membrane memoir memorandum memorial menace menstruation mentor mercenary merchandise merciful merciless mercury meritorious mesh messenger metaphor meteor
  meticulous meticulously metropolis microbe microscope migrate migration militant militia mill mimic miner mingle miniature ministry misappropriate miscellaneous mischief mischievous misconduct miser miserly misguided misjudge
  missile missionary mist mistress mock mockery moderation modernization modesty moisture mold mole molecule molecular momentary monarch monarchy monastery monetary monk monologue monotonous monument moor morale mortal mortgage
  mortality mosque mount mourn mourning muddle muddled muddleheaded muddy mumble mundane municipal municipality mural muscular mustache mutation mutiny mutter mutually myriad myth mythical mythology naked narrate narrative narrator
  nasal nationalism nationality nationalist naughtiness naval navigate navigation nausea nauseous necessity needy negligence negligent negligible nest neurotic neutron nickname nimble nobility noble nominal nonsense nostalgia
  notable notary notorious nourish nourishing nourishment novelty novice numb nun nurture nutrient nutritious nylon oath obese obesity obituary obscene obsession obsessed obsolete obstinate obstruction occupant occurrence odor
  offensive offering offspring ominous omission omen omnipotent onset onslaught ooze opaque openness operational oppressive optical optics optimism optimum oracle orator orbit orchard ordeal orderliness ordinance ore organic
  organism orient oriental orientation ornamental orthodox oscillate ostentatious oust outbreak outburst outcast outdated outdo outlaw outlet outrage outset outsider outsource outskirts outspoken outstrip overbearing overcast overdo
  overdue overflow overhaul overhead overjoyed overlap overload overly overrun oversee overturn overview overwork pacify pact paddy painstaking pale pamphlet panel panorama pant paradox parasite parchment pardon parliament parry
  partisan pastime pastoral pasture patch pathetic patriarch patriot patriotism patrol patron patronize paralysis paralyze paralyzed parameter paternal pave pavilion pawn peak pearl peck pedestrian pedigree peel peerless penetrate
  penetrating peninsula pension perch perfunctory peril perilous periodic periodical periphery perish perjury perpetual perplexed persecute persecution perseverance persevere pervade perverse pesticide pest petition petty phase
  phonetic pierce piety pigment pilgrim pilgrimage pillar pinch pious piracy pirate pit pitiful placate placid plague plain plaintiff plait plank plantation plaster plateau plausible playful plead plight plow plough pluck plump
  plunge plural pneumonia poise polar polarize pole polemic politician pollen pollinate polygamy pompous ponder pontiff pornographic pornography porous port portable portion posterity posthumous posthumously posture potent
  practicable practitioner pragmatic preach precarious precedent precipice precipitate precision preclude precocious predecessor predicament predominant preface prefecture prefix prejudiced preliminary prelude premature premise
  premium premonition preoccupied prerequisite presage prescribe preside prestigious presume presumption presumptuous pretentious pretext prevalent prey prick priest primeval prior pristine privatize probability probation probe
  procession procrastinate prodigal prodigy productive productivity profane proficient profile profiteer profound progressive projectile proletarian proletariat prolific prolong promulgate propagate propel prophecy prophet propose
  proprietor prose prosecute prosecution prosecutor prostitute prostitution prostrate protagonist protective protocol prototype protrude proverb provincial provision provisional provocation provocative prowess proximity proxy
  prudent prudence prune pseudonym puberty puff pulse punctual punctuation punitive puppet purge purify puritan purity purport purposely quack quagmire quake quarantine quarry quarterly quell quench quest quiver quotation radar
  radiant radiate radiation radius raft rally rampage rampant ransom rapport rapture rash ration rationale rattle ravage ravine raze realism reap reasoning reassure rebate rebellion rebellious rebirth reborn rebuff rebut receding
  recipient reciprocal reciprocate recluse recollect recollection reconnaissance reconsider recount rectify rectification recuperate recur redeem redemption redress redundant reed reel referendum reference refinement reflex refrain
  refrigerate refuge regain regime regiment regress rehabilitate rehearse rehearsal reimburse reincarnation reinforce reinstate rejoice rejuvenate relapse relativity relay relentless relevance relic relics relinquish relish remnant
  remnants remorse remuneration render rendezvous renounce renown repay repel repent repentance repercussion replenish replica repress repression reprimand reproach reproduce reproduction reptile republic repulse repulsive reputable
  reservoir reside residence residual residue resilient resonance resonate resort resourceful respectful respiration respiratory resplendent restless restructure resurgence resurrect retaliate retaliation retard retina retort
  retract retrace retrieve retrospect revelation revel revere reverence reverent reversal revert revival revoke revolt revolve rhetoric rhetorical rhyme riddle ridge righteous righteousness rigorous rigor rinse ripple rite rivalry
  roam roar robe robust rogue rot rotten rotation roundabout rubble rudiments ruffian rugged rumble rupture rural rust rustic rustle saber sabotage saddle saga sage saint salient saliva salute salvage salvation sanatorium sanctuary
  sane sanitary sanitation sanity satire satirical satirize saturate saturated savage savor scaffold scam scapegoat scar scarcity scent scepter schizophrenia scoundrel scourge scout scramble scrap scrape scratch scream screw script
  scripture scroll scrupulous scrutinize scrutiny sculptor seal seam seaport seaweed seclude secluded secrete secretion secretive section secular sediment seduce seductive seep segment segregate semen semiconductor senate senile
  seniority sensational sensual sensuous sentiment sentimental sentinel sequel serene serenity servant servile servitude severity shackle shackles shaft sham shameless shameful shatter shaved shed sheen sheer shell shepherd shield
  shimmer shipwreck shiver shocking shoddy shoot shore shovel shrewd shriek shrill shrine shroud shrub shun shuttle siege sieve sigh signify silhouette silicon simile simulate simulation simultaneous simultaneously sin sincerely
  sinister sip siren skeleton skeptical sketch skim skull slack slander slap slash slaughter slay sleek slender slick slim slope sloppy slot sluggish slump sly smash smear smelt smug smuggle smuggling snatch sneak sniff snob
  snobbish soak sob sober sociable socialism socialist sociology sojourn solace solar solicit soliloquy soluble solvent somber soothe sordid sorrowful soundness souvenir sovereign sow spacious spank spark sparkle sparse spasm spear
  species specimen specious spectacle spectacular spectrum speculate speculation speculator speechless sphere spin spine spinal spiral spite splash splendid splendor splice spokesman spokesperson spontaneously spouse sprain sprawl
  spray sprinkle sprout spur spurious spy squad squadron squander squat squeeze stab stack stagger staggering stagnate stagnation stain stake stale stalemate stalk stammer stance standardize standpoint starch startled starvation
  statesman static stationery stature statute steadfast steadfastly stealth stealthily stealthy steam steer stem stench stereotype stereo sterile sterilize steward stifle stifling stigma stimulant stimulation stimulus sting stingy
  stink stinking stipulate stipulation stitch stockade stockpile stomp storehouse stout stow straightforward strain strait strand strangle stratagem strategist stratum strenuous stricken stride strife stringent strip stripe stroke
  stronghold studio stunned stunt stupor sturdy stutter subconscious submerge submissive submission subordinate subscribe subscription subsequent subservient subsidiary subsidence subsist subsistence subvert successor succession
  succinct succumb suffocate suffocating suffrage suitor sulk sulfur sullen sultry sumptuous sundry sunken superfluous superimpose supernatural supersede superstar supple supplementary suppression supremacy surcharge surge surging
  surmise surmount surname surrogate surveillance susceptible suspense suspension swagger swamp swarm sway sweeping swell swift swindle swindler swing swirl sword sworn sycophant syllable syllabus symmetry symmetrical symphony
  synonym syntax synthesis synthesize syndrome taboo tacit taciturn tact tactful tactic taint talisman tangible tangle tangled tantrum tariff tarnish tassel tattered tattoo taunt tavern teem teeming teeter telegraph telescope
  temperament tempered temperance tempest template tempo tenacious tenacity tentative tenure terminal terminate terminology terrace terrain terrestrial terrific terrified territorial terrorist terrorism testicle textile texture thaw
  theology theorem thermal thermometer thesis thicket thigh thorn thorny thoroughfare thoughtless threshold throb throne throng thrust thug thump thwart tide tier tilt timber timbre timetable tint tiresome titanium toast tobacco
  toil token tomb tombstone tonic torment torpedo torrent torrential torso tortoise tortuous toss totalitarian touching towering toxin trademark tragic trainee trajectory tramp trample tranquil tranquility transaction transcend
  transcribe transcript transgress transient transitional transitory transmission transpire transverse traverse tray treacherous treachery tread treason treasure treasury treatise treaty trek tremendous tremor trench trespass
  tribute tributary trickle trim triple trivia troop tropical trot troupe trousseau truce trumpet trunk truss trustworthy truthful tug tumble tumor tumult tumultuous turbid turbine turbulence turbulent turf tutorial twig twilight
  twist twisted tycoon typhoid tyrant ugliness ulcer ulterior ultrasonic ultrasound unanimous unanimously unassuming unauthorized unbiased unbridled unchecked uncommon unconventional uncouth undaunted undeniable underestimate
  underlying undertaking undo undulate unearth uneven unfamiliar unfathomable unfold unfounded unfavorable ungrateful unhindered unilateral unintentional unintentionally uninterrupted universally unjust unkempt unleash unload
  unmarried unorthodox unparalleled unpopular unpredictable unravel unrequited unrest unrestrained unrivaled unruly unscrupulous unselfish unsettled unspeakable untie unveil unwieldy unyielding upbringing upheaval uphill upper
  upright uprising uproar uproot upstart upstream urine urinate usurp utensil uterus utility utilize utopia utterance vacancy vacate vacuum vagabond vagrant valiant valiantly validity valor valve vanguard vanity vanquish vapor
  vapour variable variant variation vat vault vegetation vehement veil vein velocity velvet vendor venerable vengeance venom vent ventilate ventilation verbal verbose verdict verge verify verification vermilion versatile verse
  vessel vest veto vexed vibrate vibration vicinity vicissitudes victor victorious vigilance vigilant vigor vile villa villain vindicate vindictive vine viral virtuous virulent viscous vista vitality vocal vocation vociferous vogue
  volatile volley voltage volume voluptuous voracious vow voyage wade wail walnut wane wanton ward ware warlike warlord warlords warp warrant warrior warship wary wasteland watchful watchtower watertight waver wax wayward weave
  wedge weed weep weird weld whim whimsical whip whirl whirlpool whirlwind whisker wholehearted wholeheartedly wholesale wholesaler wicked widen widower width wield wild wilderness wile will wilt windfall winding witch witchcraft
  withdrawal wither withered withhold witty wizard woe womb wooded workmanship workshop worldly worldwide worm worn worsen woven wrangle wrath wreath wreck wrest wretched wring writhe wrongdoing wrongly yearn yearning yeast yoke
  yolk zealous zenith zigzag zinc fibrous sine blot bounded boundless blades ink combat's warfare sentry defecate betrothal beacon grenade notch predicate verdant nucleus derivative quantum disdain fondle indefatigable etymology
  paradigm frigate deformity malformation propitious impunity fornicate celluloid exogenous
  `,
];
/** Words that carry no difficulty of their own */
const FILLERS = `
  a an the of to at by for with from as is are be been being was were am has have had having does did done can could may might would shall should must not no or and but so than then such sb sth sb's sth's one's oneself its their
  them it him us me whom whose which these those etc esp eg ie lit fig abbr aka cl used into onto over upon away all any each every some both either neither own somebody anyone most least lot lots kinds types words terms characters
  expressions refer refers referring esp. become becoming becomes made making given giving getting got taking taken going gone goes comes coming let keeping makes per via non e.g against toward ways parts places times commonly
  typically formerly literally figuratively able cannot can't don't doesn't isn't won't it's there's quite rather even yet well
`;

// ── Reading the gloss ─────────────────────────────────────────────────────────────────────────────────────

interface Sense { text: string; labels: string }

/** Senses of a CC-CEDICT gloss: split at semicolons outside brackets, without measure words, Chinese forms and pinyin; the remarks in brackets are kept apart */
function sensesOf(english: string): Sense[] {
  const parts: string[] = [];
  let depth = 0, from = 0;
  for (let i = 0; i < english.length; i++) {
    const c = english[i];
    if (c === '(' || c === '[') depth++;
    else if (c === ')' || c === ']') depth = Math.max(0, depth - 1);
    else if (c === ';' && depth === 0) { parts.push(english.slice(from, i)); from = i + 1; }
  }
  parts.push(english.slice(from));
  return parts.filter(p => p.trim() && !/^\s*CL:/.test(p)).map(p => {
    const labels = [...p.matchAll(/\(([^()]*(?:\([^()]*\)[^()]*)*)\)/g)].map(m => m[1]).join(' | ');
    const text = p.replace(/\([^()]*(?:\([^()]*\)[^()]*)*\)/g, ' ').replace(/\[[^\]]*\]/g, ' ').replace(/[\u3000-\u9fff\u{20000}-\u{3ffff}|]+/gu, ' ').replace(/\s+/g, ' ').trim();
    return { text, labels };
  });
}

const CONCEPT = new Map<string, number>();
TIERS.forEach((words, tier) => { for (const w of words.split(/\s+/)) if (w && !CONCEPT.has(w)) CONCEPT.set(w, tier + 1); });
const FILLER = new Set(FILLERS.split(/\s+/).filter(Boolean));
/** An English word that is in none of the lists: usually a rare thing or a term */
const UNKNOWN = 5.7;

function conceptOf(token: string): number | null {
  const direct = CONCEPT.get(token);
  if (direct !== undefined) return direct;
  if (FILLER.has(token)) return null;
  const stems = [
    token.replace(/'s$/, ''), token.replace(/s$/, ''), token.replace(/es$/, ''), token.replace(/ies$/, 'y'), token.replace(/ves$/, 'f'), token.replace(/ed$/, ''), token.replace(/d$/, ''),
    token.replace(/ied$/, 'y'), token.replace(/ing$/, ''), token.replace(/ing$/, 'e'), token.replace(/(.)\1(ing|ed|er)$/, '$1'), token.replace(/ly$/, ''), token.replace(/ily$/, 'y'),
    token.replace(/ness$/, ''), token.replace(/iness$/, 'y'), token.replace(/er$/, ''), token.replace(/er$/, 'e'), token.replace(/est$/, ''), token.replace(/iest$/, 'y'), token.replace(/ier$/, 'y'),
  ];
  for (const s of stems) if (s !== token && s.length > 2) { const tier = CONCEPT.get(s); if (tier !== undefined) return tier + (/(ness|ly)$/.test(token) ? 0.4 : 0); if (FILLER.has(s)) return null; }
  for (const prefix of ['un', 're', 'non', 'over', 'mis', 'pre', 'anti', 'sub', 'super', 'inter', 'self', 'semi', 'multi']) {
    if (token.startsWith(prefix) && token.length > prefix.length + 3) { const tier = CONCEPT.get(token.slice(prefix.length)); if (tier !== undefined) return Math.min(5.5, tier + 1); }
  }
  if (/^\d+$/.test(token)) return null;
  // streetlight, playlist, greenhouse: as easy as the two words in it
  for (let i = 3; i <= token.length - 3; i++) {
    const p = CONCEPT.get(token.slice(0, i)), q = CONCEPT.get(token.slice(i)) ?? CONCEPT.get(token.slice(i).replace(/s$/, ''));
    if (p !== undefined && q !== undefined && p <= 4 && q <= 4) return Math.max(p, q, 1.8) + 0.4;
  }
  return TERM_ENDING.test(token) ? 6.6 : UNKNOWN;
}
const TERM_ENDING = /(itis|osis|oses|emia|aemia|ase|ide|ine|ate|yl|ium|oid|ology|ometry|ogram|graphy|pathy|ectomy|plasty|cyte|phyll|saur|saurus|aceae|idae|ism|ene|ane|ose|ite|scope|meter|tomy|genic|lysis|morph|phase|trophic|polymer|nomial)s?$/;

/** How demanding the idea of one sense is, 1 (everyday, concrete) to about 6.5 (terms) */
function demandOf(text: string): { value: number; unknown: number; n: number } {
  const tokens = text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’‘]/g, "'").toLowerCase().replace(/[^a-z' -]/g, ' ').split(/[\s-]+/).map(t => t.replace(/^'+|'+$/g, '')).filter(t => t.length > 1);
  const tiers = tokens.map(conceptOf).filter((t): t is number => t !== null);
  if (tiers.length === 0) return { value: tokens.length ? 2.6 : 4, unknown: 0, n: 0 };
  const max = Math.max(...tiers), mean = tiers.reduce((a, b) => a + b, 0) / tiers.length;
  // A long explanation says that there is no plain English word for it
  const explained = tiers.length > 6 ? 0.5 : tiers.length > 4 ? 0.25 : 0;
  return { value: 0.5 * max + 0.5 * mean + explained, unknown: tiers.filter(t => t >= UNKNOWN).length, n: tiers.length };
}

// ── Names ─────────────────────────────────────────────────────────────────────────────────────────────────

type Rule = [test: RegExp, code: string, base: number];
/** Capitalised readings: what kind of name it is, and how much one has to know for it. The first rule that fits counts. */
const COUNTRIES = 'China|Japan|Korea|North Korea|South Korea|Mongolia|India|Pakistan|Nepal|Thailand|Vietnam|Laos|Cambodia|Myanmar|Burma|Malaysia|Singapore|Indonesia|Philippines|Australia|New Zealand|Russia|Ukraine|Poland|Germany|France|Britain|England|Scotland|Ireland|Wales|United Kingdom|Spain|Portugal|Italy|Greece|Turkey|Switzerland|Austria|Netherlands|Holland|Belgium|Denmark|Sweden|Norway|Finland|Iceland|Hungary|Czech Republic|Romania|Bulgaria|Serbia|Croatia|Egypt|South Africa|Kenya|Nigeria|Ethiopia|Morocco|Algeria|Israel|Palestine|Iran|Iraq|Saudi Arabia|Syria|Afghanistan|Kazakhstan|Canada|United States|America|USA|Mexico|Cuba|Brazil|Argentina|Chile|Peru|Colombia|Venezuela|Europe|Asia|Africa|North America|South America|Latin America|Antarctica|Taiwan|Hong Kong|Macau|Macao|Tibet';
const CITIES = 'Beijing|Shanghai|Guangzhou|Shenzhen|Tianjin|Chongqing|Chengdu|Wuhan|Nanjing|Hangzhou|Suzhou|Xi\'an|Qingdao|Dalian|Harbin|Xiamen|Kunming|Guilin|Lhasa|Taipei|Kaohsiung|Tokyo|Osaka|Kyoto|Seoul|Bangkok|Hanoi|Jakarta|Manila|Delhi|New Delhi|Mumbai|Dubai|Moscow|Berlin|Munich|Hamburg|Frankfurt|Vienna|Zurich|Geneva|Paris|London|Rome|Milan|Venice|Florence|Madrid|Barcelona|Lisbon|Amsterdam|Brussels|Copenhagen|Stockholm|Oslo|Helsinki|Prague|Budapest|Warsaw|Athens|Istanbul|Cairo|Jerusalem|Sydney|Melbourne|New York|Los Angeles|San Francisco|Chicago|Boston|Washington|Seattle|Las Vegas|Hollywood|Toronto|Vancouver|Rio de Janeiro';
const NAMES: Rule[] = [
  [new RegExp(`^(the )?(${COUNTRIES})(,? (country|capital)\\b.*)?($|[;,(]| or | \\()`), 'well-known-country', 3.7],
  [new RegExp(`^(${CITIES})( city)?\\b(?! (river|sea|lake|treaty|incident|protocol|university|massacre|county|district|opera))`, 'i'), 'well-known-city', 4.1],
  [/\b(erhua )?variant of\b|^see /i, 'variant-form', 5.4],
  [/\bfestival\b|New Year|Christmas|\b(Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)\b|\bDay\b/, 'festival-or-day', 3.6],
  [/^(the )?[A-Z][a-z]+(ese|ish|ian|an|i|ic)? (language|person|people|food|cuisine|dish)\b|\blanguage\b(?!.*(family|branch|spoken))|\(language\)/, 'people-and-language', 3.9],
  [/\b(county|district|township|banner|town|village|subdistrict|county-level city|new area)\b/i, 'local-place', 6.1],
  [/\bprefecture(-level)?\b|\bautonomous\b/i, 'chinese-place', 5.5],
  [/\bprovince\b(?! of| in| [A-Z])|\bmunicipality\b/i, 'chinese-place', 5],
  [/\((c\. |ca\. |b\. |born )?\d{3,4}\s*(BC)?\s*[-–]|\(\d{2,4}-|\bborn (in )?\d{4}|\((personal |given |male |female )?name\)|\bpen name\b/, 'personal-name', 6],
  [/surname/i, 'surname', 5.2],
  [/\b(dynasty|dynasties|emperor|reign|kingdom|warlord|Warring States|Spring and Autumn|Three Kingdoms|rebellion|uprising|treaty|incident|BC\b|Qing|Ming|Tang|Song|Han)\b/, 'history', 6.1],
  [/\b(god|goddess|deity|Buddha|Buddhis[tm]|Bodhisattva|Daois[tm]|Bible|biblical|gospel|saint|mytholog\w*|legendary|sutra|scripture|Islam\w*|Christian\w*|Catholic\w*|Confuci\w*)\b/i, 'religion-and-myth', 6.2],
  [/\b(constellation|star|nebula|galaxy|asteroid|comet)\b/i, 'astronomy', 6],
  [/\b(novel|film|movie|series|opera|poem|poet|book|classic|classics|painting|play by|song|anime|manga|album|game)\b/i, 'work-title', 5.7],
  [/\b(brand|company|corporation|airline|airlines|supermarket|website|software|search engine|social media|Inc|Ltd|operating system|messaging|app)\b/i, 'brand', 4.6],
  [/\b(university|college|institute|academy|school)\b/i, 'institution', 4.9],
  [/\b(newspaper|magazine|agency|news|daily|times|television|broadcasting)\b/i, 'institution', 5.2],
  [/\b(party|committee|ministry|organization|organisation|association|bureau|commission|council|union|league|bank|court|congress|army|department|federation|fund|office)\b/i, 'institution', 5.3],
  [/\b(era|epoch|period|law|act|theorem|effect|syndrome|disease|scale|war|battle|revolution|movement)\b/i, 'named-concept', 5.8],
  [/\bcapital (city )?of\b|\bcountry\b|\bcontinent\b|\bocean\b|\brepublic\b/i, 'country-or-capital', 4.6],
  [/\b(US state|state of|state in|state,)\b/i, 'foreign-place', 5.1],
  [/\b(river|mountain|mountains|mount|mt|lake|island|islands|sea|gulf|bay|strait|peninsula|desert|plateau|basin|port|pass|region|city|area|valley|canyon|station|airport|temple|park|road|street|square|tower|bridge|palace)\b/i, 'geography', 5.2],
  [/\b(tribe|ethnic|minority|nationality|indigenous)\b/i, 'people-and-language', 5.6],
];

// ── Fields and registers ──────────────────────────────────────────────────────────────────────────────────

type Shift = [test: RegExp, code: string, plus: number];
const FIELDS: Shift[] = [
  [/bird species/i, 'species', 2.2],
  [/\b(TCM|Chinese medicine|acupuncture|acupoint|materia medica|meridian)\b/i, 'chinese-medicine', 1.6],
  [/\b(Buddhis[tm]|Sanskrit|Daois[tm]|Taois[tm]|Catholic|Christian\w*|Islam|religion|sutra)\b/i, 'religion', 1.3],
  [/\b(chemistry|biochemistry|enzyme|chemical compound|organic|mineralogy|metallurgy|molecular|isotope|C\d*H\d+\w*)\b/i, 'chemistry', 1.3],
  [/\b(medicine|medical|anatomy|physiology|pathology|med\.|pharm\.|disease|pharmacology|epidemiology|dentistry|psychology|psychiatry)\b/i, 'medicine', 0.8],
  [/\b(botany|zoology|biology|taxonomy|genus|entomology|genetics|paleontology|ecology)\b/i, 'biology', 1.1],
  [/\b(physics|mechanics|optics|electronics|elec\.|electricity|thermodynamics|astronomy|geology|mining|meteorology|seismology|soil|engineering|hydraulics)\b/i, 'science', 1.1],
  [/\b(math\.?|geometry|calculus|statistics|algebra|logic|topology|trigonometry|probability)\b/i, 'mathematics', 0.8],
  [/\b(linguistics|phonetics|grammar|rhetoric|phonology|prosody|typography|philology|punct\.)\b/i, 'linguistics', 0.9],
  [/\b(law|legal|court|contract law)\b/i, 'law', 0.8],
  [/\b(finance|economics|accounting|accountancy|stock market|banking|trade|commerce|securities)\b/i, 'finance', 0.7],
  [/\b(military|army|weapon\w*|missile|navy|troops|artillery|aviation|nautical)\b/i, 'military', 0.7],
  [/\b(architecture|printing|textiles?|agriculture|photography|ceramics|carpentry|forging|agronomy|sericulture)\b/i, 'craft', 0.7],
  [/\b(theater|theatre|opera|calligraph\w+|music|philosophy|art|painting|dance)\b/i, 'arts', 0.5],
  [/\b(computing|computer|software|Internet|telecommunications|network|programming|gaming)\b/i, 'computing', 0.4],
  [/\b(mahjong|golf|poker|card game|baseball|gymnastics|diving|billiards|snooker|Go|chess|fencing|judo)\b/, 'game-terms', 0.6],
];
const REGISTERS: Shift[] = [
  [/\b(archaic|obsolete|classical|ancient)\b/i, 'archaic', 2.4],
  [/\b(literary|formal writing|poetic|written)\b/i, 'literary', 1.7],
  [/\b(old|old term|in former times|former times|in imperial China|imperial|feudal|historical|traditional|Qing|Ming|Tang|Song|Yuan|Han|dynasty|pre-1949|Cultural Revolution|Mao)\b/, 'historical', 1.5],
  [/\b(dialect|Cantonese|Shanghainese|topolect|Hokkien|Taiwanese|Beijing dialect)\b/i, 'dialect', 1.5],
  [/\b(honorific|humble|courteous|polite)\b/i, 'polite-form', 0.8],
  [/\b(slang|neologism|jocular|internet slang|buzzword)\b/i, 'slang', 0.5],
  [/\bTw\b|\bTaiwan\b/, 'regional', 0.5],
  [/\b(HK|Hong Kong|Macau|Singapore|Malaysia)\b/, 'regional', 0.7],
];
/** Not for training: abusive, sexual or drug words and slurs. The difficulty is judged as for any other word. */
const COARSE = /\b(vulgar|derog\w*|pejorative|insult|offensive|slur|curse|swear|taboo|penis|vagina|vulva|testic\w*|scrotum|semen|ejaculat\w*|masturbat\w*|orgasm|intercourse|sexual\w*|sex|porn\w*|erotic|prostitut\w*|brothel|whore|slut|bitch|bastard|fuck\w*|shit|fart|ass|asshole|rape\w*|incest|condom|copulat\w*|heroin|cocaine|opium|marijuana|drug addict|bugger\w*|sodomy|concubine|lecher\w*|lewd|obscene|suicide|corpse|behead\w*|castrat\w*|cuckold\w*|narcotics?|drug (dealer|trafficker|trafficking|addiction|addict)s?|nude|nudity|menstrua\w*|contracepti\w*|sexy|hooker|fetish\w*|pervert\w*|pedophil\w*|excrement|feces|poop|shitty|damn\w*|moron|idiot|imbecile)\b/i;
const EXPLAINED_NAME = /\b[A-Z][a-z]+ [a-z]+(?: var\. [a-z]+)?\b/;

/** What the thing itself is, for glosses without a remark: names the reason, does not change the difficulty */
const TOPICS: [test: RegExp, code: string][] = [
  [/\b(acid|oxide|chloride|sulfate|nitrate|isotope|polymer|enzyme|alkaloid|ether|hydrocarbon|sodium|potassium|calcium|methyl|ethyl|benzene)\b/i, 'chemistry'],
  [/\b(\w+(itis|osis|emia|ectomy|pathy)|syndrome|disease|tumou?r|infection|artery|vein|bone|gland|muscle|nerve|tissue|surgery|vaccine|fever|cancer|ulcer|organ|cells?|blood|lung|kidney|liver|skin)\b/i, 'body-and-health'],
  [/\b(bird|fish|insect|beetle|snake|lizard|monkey|deer|whale|shark|crab|shrimp|butterfly|moth|spider|frog|turtle|duck|goose|owl|eagle|hawk|mammal|animals?|worm|shell|clam|fowl)\b/i, 'animals'],
  [/\b(tree|shrub|herb|flower|plant|grass|bush|fern|orchid|vine|bamboo|pine|leaf|root|seed|wood|fruit|berry|mushroom|fungus)\b/i, 'plants'],
  [/\b(soup|sauce|noodles?|rice|dumplings?|cake|bread|meat|pork|beef|cheese|wine|liquor|tea|dish|cook|cooked|fried|stew|stewed|food|spice|vegetable|beans?|candy|cooking|dessert)\b/i, 'food'],
  [/\b(clothes|clothing|garment|dress|shirt|robe|hat|cap|shoes?|boots|cloth|fabric|silk|cotton|textile|sewing|embroider\w*)\b/i, 'clothing'],
  [/\b(tool|machine|engine|device|instrument|apparatus|equipment|valve|pump|pipe|wire|screw|blade|saw|drill|gear|meter|gauge|vehicle|truck|ship|boat|aircraft)\b/i, 'tools-and-machines'],
  [/\b(weapon|missile|troops|army|soldier|attack|bomb|gun|battle|enemy|war|military|naval)\b/i, 'military'],
  [/\b(tax|stocks?|bank|loan|price|market|capital|investment|interest|funds?|shares|debt|goods|trade|business|company|account)\b/i, 'finance'],
  [/\b(law|legal|crime|criminal|court|police|prison|punish\w*|sentence|evidence|lawsuit|judge)\b/i, 'law'],
  [/\b(emotion|feel|feeling|sad|angry|grief|sorrow|love|hate|fear|joy|anxious|melancholy|resent\w*|shame|proud|arrogant|stubborn|greedy|cruel|cunning|character|temperament|mood)\b/i, 'feeling-and-character'],
  [/\b(speak|say|speech|talk|words|tell|criticize|scold|slander|praise|argue|debate|rebuke|flatter\w*|chatter|gossip|rumou?r|denounce|admonish)\b/i, 'speech-and-judgement'],
];

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));
/** Characters a learner meets in the first year or so, and the ones that follow. My own selection by use and shape, not an official list. */
const FIRST_CHARACTERS = new Set(
  '一二三四五六七八九十百千万零两半个第几多少大小高低长短新旧老好坏对错快慢早晚远近冷热左右前后上下里外东南西北中间旁边面我你他她它们您自己人男女孩子儿爸妈哥姐弟妹爷奶叔阿姨朋友先生太师同学板家名字姓叫谁什么怎样哪那这为因所' +
  '以但是可如果虽然还也都很非常真最更又再只就才已经正在着了过的地得吗呢吧啊和跟与或吃喝饭菜米肉鱼鸡蛋牛羊茶水汁酒糖盐瓜苹包饺汤餐午味甜酸辣饿饱渴杯碗盘筷看见听说话读写习问答教课书本笔纸词句语文汉英国考试题班校室懂会知道记忘' +
  '想要愿意能应该必须喜欢爱怕觉希望认识准备开始完成结束做作用找给送拿放带来去回到进出走跑站坐起睡醒床休息玩笑哭唱歌跳舞打球游泳运动画照片拍电影视脑机手网线接等帮助忙介绍谢请客气不没有关系迎祝年月日号星期天今明昨时候分钟刻点' +
  '周春夏秋冬节假雨雪风云阳阴晴山河海花草树木火土石空光黑白红黄蓝绿色车公共汽铁租飞船行骑路街口桥票场身体头发脸眼睛耳朵鼻牙脚腿心病疼药医院感冒烧衣服裤裙鞋帽穿戴洗干净脏件条双张辆块元角钱买卖贵便宜店商超市银刷卡付费房门窗桌' +
  '椅灯墙楼层梯厨卫厕具冰箱调狗猫鸟马物园事情工司理员议办法方思每次些各别其全部当特定直总从往向离比让被把由于而且者兴乐难累急努力聪漂亮安静闹重简单容易轻胖瘦矮美丽帅活世界城历史化育音闻故信邮址务警察护士换借收变现决选择参加' +
  '检查练复预旅入减数主无业内目平性表种反原相通合立');
/** Easy to read, but as part of a word usually a sign of written style: 归来, 步入, 其中, 从影 */
const BOOKISH = new Set('其而于以之者所凡从归施川夕众著择皆亦则即至致及与且故何未已将令若予赴觅获取容步入此为由非无既夫尔君吾仍尚须需并均系属含述述称谓勿莫岂');
const NEXT_CHARACTERS = new Set(
  '按案暗岸奥拔罢摆败拜般版扮伴瓣榜膀傍棒薄宝保报抱背倍贝辈奔笨彼毕闭壁避编鞭遍辨辩标宾兵饼并播波博伯补捕布步材财彩采踩残惨仓操册侧测策曾插叉差拆产颤尝偿厂畅倡抄朝潮吵炒彻沉陈晨称趁程承诚乘惩池迟尺齿翅充冲虫崇抽愁仇丑臭初除' +
  '础储处触川传创吹垂纯醇此刺凑粗促醋村存寸措达待袋代担胆淡弹党档挡刀导岛倒蹈盗德登滴敌底抵帝递典殿垫钓掉跌丁顶订丢洞冻斗豆督毒独堵肚度渡端段断锻堆队吨蹲顿夺躲鹅额恶恩尔罚乏翻凡烦繁返犯泛范防妨仿访纺废肺沸纷粉份愤奋丰封疯逢' +
  '缝佛否夫肤扶浮幅福府辅腐父负妇附副富腹覆改概盖甘赶敢刚钢岗港搞告搁胳割革隔根供宫恭贡沟构购够姑孤古骨鼓固顾挂怪官冠观管惯灌罐广归规鬼柜桂跪滚锅裹害含寒喊汗航毫豪浩何核荷盒贺痕恨恒横衡轰洪宏喉猴厚呼忽胡湖虎互户滑划华怀环缓' +
  '幻患荒慌皇灰挥恢辉毁汇绘惠婚浑混魂伙货获祸击积基激极及级即集籍辑疾挤脊技际季继寄既迹绩济计纪夹佳嘉甲价架嫁稼尖坚监兼煎肩剪鉴键健舰渐践建江将奖讲降酱交郊浇骄胶焦轿较阶揭截竭洁解届巾金津筋仅紧锦尽劲晋禁京惊精井景竞竟镜境敬' +
  '径究纠久救居局举巨拒距剧惧据聚捐卷倦绝掘军均君菌刊康抗烤靠科棵颗壳咳克肯恳坑孔恐控扣枯苦库酷夸跨宽款狂况矿亏困扩括阔拉落啦赖兰拦篮览懒烂浪劳牢姥雷泪类璃梨礼李厉利励例粒连怜联廉炼恋链良凉梁粮粱量谅疗辽料列烈裂猎邻林临淋灵' +
  '铃龄领令另流留刘龙笼聋漏露卢炉鲁陆录鹿律率略伦轮论罗萝骆络履虑麻骂码迈麦脉馒满漫毛矛茂贸貌眉梅媒煤闷盟猛梦迷谜秘密蜜眠棉免勉苗描秒妙庙灭民敏命摸模膜磨末沫莫墨默谋某母亩牧幕慕纳耐奈尼泥念娘尿宁凝扭农浓弄奴怒暖欧偶爬排牌派' +
  '攀盼判叛抛炮泡陪培赔佩配喷盆棚蓬碰批披皮疲脾匹僻偏篇骗飘贫品乒评凭瓶泼迫破扑铺葡朴普谱妻戚欺漆齐奇旗企启弃器恰迁牵铅签潜浅欠枪强抢悄敲瞧巧切亲侵勤琴青倾清庆穷求区曲渠取趣圈权泉拳劝缺却确群燃染嚷绕惹仁忍扔仍荣柔乳辱软瑞弱' +
  '洒塞赛伞散扫杀沙傻晒删衫闪善扇伤赏尚稍勺舌蛇设社射摄涉伸深神审甚慎升声牲胜绳省圣盛剩尸失施湿诗食实拾使驶示式势适释守首寿受授售兽殊舒疏输熟暑属鼠术述竖摔甩爽税顺私斯死似寺松宋搜苏俗素速诉塑宿算随岁碎损缩索锁塔踏抬态贪滩谈' +
  '坦探叹躺趟烫涛逃桃陶淘套腾提替填挑贴帖厅庭停挺童铜桶统痛偷投透突图徒途涂屠吐兔团推退吞托拖脱驼瓦歪弯湾丸顽挽王亡危威微围违唯维伟伪尾委未位胃谓慰温稳卧握乌污屋武伍误夕吸析悉惜稀牺席袭戏细虾峡狭吓鲜闲弦贤咸显险县献限宪陷乡' +
  '香详享响项象像橡消销晓孝效歇协胁斜谐携欣辛刑形型幸胸雄兄熊秀袖虚需许序叙绪续蓄宣悬旋血寻训讯迅压亚咽烟延严言岩沿研颜掩演厌艳宴验焰央扬杨仰养氧腰邀摇咬耀野页叶夜液依仪移遗疑乙倚义亿忆艺异役译益谊逸毅引饮隐印婴营赢映硬拥永' +
  '勇优忧幽悠尤油幼诱余娱愚予宇羽玉域欲遇御裕誉圆援缘源怨约跃越允晕韵杂灾载宰暂赞遭糟造燥则责泽增赠扎炸宅窄债占战章涨掌丈帐账障招召赵折哲针珍诊阵振震镇争征整证政之支枝织值职植殖止旨指至志制质治致智置终众舟州洲粥皱珠株诸猪竹' +
  '逐煮住注驻著筑抓专转赚庄装壮状撞追捉资姿滋紫宗综纵奏足族阻组祖嘴罪醉尊遵座傅症癌瘤炎肝肾肌脖唇菠莓橙柠檬葱蒜姜卜茄椒蟹鸭狮豹狼狐龟蛙蚊蝇蜂蝶蚁袜壶铲毯枕褥屉钥匙钉锤梳膏皂台乱丝功任洋修展肠藏股爆巴格堂辞若逆搭田肥纹丧伏驾' +
  '符拼攻脂吉杆持磁肿柴羞拐悔菊丘抹慈聊旦爪贩渣撑抚叠兜恼仗桑棋串券屁盲鸣悲婆裁擦臣碱邪扯昏催锋雾寡摊拨申臂剑贷筒挨稿穴勾衰抑拌拣瓷呆妆娃扁耍砖溶诈峰栏霸凶钻浆频哀搬踢撕翔趋忠俱伐芽碟皆撤添驰宙杰乃丛嗓蹄斤坡扒扰坛艘荐芬尘糊' +
  '鸦番劣哄笛漠颈轴讨胎谷喂艰');
/** Later characters that modern words still use all the time; what is in none of the three lists is rare or bookish */
const LATE_CHARACTERS = new Set(
  '雀剂斑棕燕仙雅赤馆囊柳凤舍腺噪纤执窝胞函雕魔螺钩蒙拟晶奸犬饰栗哈戒柱溜币氯贼乎荡啄融碳箭轨氨逼淫鸥蜡薪屏黏艾腔丙砂胺鹰丹霉弓纲苍氢苯屈驱卵润栈朱酮劫裸疫俭冤酌匠泄凸筹磷葬翼禄硫糕耗锯碍拘孕撒墓杜押忌绵棍贯仔嫌祭舱斥耕缠辐' +
  '拱咖渔渊蒸娇霜崩赌妄蚕茅槽纱妖剖冗巡艇翘姬箍瞎框滥凹碑蚀粪窃孙疮炭哨哑挖涤痴拙滤屎郎氏腕柄勒埋逗骚踪沾狱聘贱饶估畏莲旷罩硅匪畜誓啤啡郁痒肢削愧泰俸攘凌滞扳赴邦酬玄诺耻坠卑灶簿垒钠梗循捷盈熏煞宠夷玻署驴隆弊衍傲钳烘凄刮戳剥' +
  '熔鄙悟械芳硝惑旱卸姆俯卒颓绒弥绞矫遮翠喻辰庸阁拓朗膝侦巢僵捧吻喘稻芝椰潭滨翁寂疹乖酪咕媚喇薯癖涌摘恬栓橘贬揽谎楚茫鳞旬魄妥愈兆锈鸽矩缀浊逝侍遣敷衬虐袍焚迂涡驯萄塌帆氟闸赐堪僧砸契泊绣昂靡眷溢饥敛猜菇筵劈勃苇垢弧渗胀鹊躁碧' +
  '襟锐蔽棱匮悦袒隙乞窜绑亭伊烛媳蛮枣腻浸葵坎询抖垣雁赋酥崖藤搏搅捣遥涕瞬溃瘾缴龈屑恤枉粘斧涩慧玛坊嚼秃缆涵杖焊陋堡钙眩逻婉藻蛤秤奢芥蛛羹窥岭祷谬侠诞拢呈颂刃颊撇岔刨廊掠渺纬怯蕾笃阀萌垃圾捞巷馅芋嫩捏蹦锡顷栽贞坟挠睦仆脆蕴惶' +
  '汛雏悍兑犀柏洛泣蠢舵衔犁钾杏恍灼腮甄竿闯苟瓢朽凳狠祥辍丫躬愣蜗旺佣缉宵耦铸铭辫寨勘瞒熬缸诡掖屡怖膊霍澡萤砍睹歹棺讳猿唤儒诵谣羡赫募冶淤筛歧叨谨脓卓帘糠涯脐寝藉薮狸绷笞绽厢晃叩谕挫槛昼缕蒂枢徽盾钦俏钞嫂卦寓冕蓉鞘勿芹囚饲腱' +
  '隽哗唐瑟肃窑墩垮塘篷肆牡梭巫溪赎蛾晦靶揉饵蔓柘沦瑰谦蚂氮怠惟婿纽嘶昔簇沃茧缚溺厦臆雇泌峻敝刁蹭褶痰蝗洽钝咒疱敞蝉壤堤豁荫疆痹炊泵撼撩樱镁芭沼焙睁贮缎蝴掷矢膛亦轩懈暇遂逊瞪瘟睫颐侣俊撰瘫勋烹笋坝嘲剃沥剿淀匀粟诀拂祈嘟溅窟埃' +
  '侄舆绸舅鲨奠隶狡殷瑕廓擅曹霭扼掀揪沧莽磕淹灸琐陡颁鳗崽忿揣糜钵魅乔侮谚悼侨僚秩嘱剔蜻诫磅陀飙萧礁泻鹏瓮娶嬉裔鳍挪弛慨拭挟掏炽绦鲤濒眶绊陨盯腋胰腌捶掬锄擎槌锚逾吝咯呕嚎惰疤凯桨槐弩匆匣赦汞钮蚤耸煽觅夥苞嘘拷骸珊淑羚隘陌眨膨' +
  '憋摹澄澈琵炙酵蠕鞍庐枚咋愉徐臻杓痨仕羔驭俩佐瞰腥枫玲霹帛玺窘抒喧眸垦幔挣渍堕橱夭嫡癫焕寥弘峦戍巍崭帧蚌疟氓盔攒掐阐搓捡枷榈滔炖炫烁灿翡盎踞蕉蹬蜕鸳呜褒瑜倪筐诤乾俐瘪殴腑炬琼蔑俄倘歼蛰澜绅厄菁谒馈吼咔嘛埠贾吭屯嵌蛊迦悸怡遏' +
  '惕慷搂歉诃琅诲颖晤柿梵栉痉蛎煲熙猖琉逛瞳鬓胯庞舔莉岂靓骡榻寰祟伎洼坪婢辜疚雹凋凛薰讥蹊舷缰咏郭呐疵啸煦蔼嚓哎啃嗅嘻粹壕甥拽嫉宛斟臊尬帷憾彬膳惫揍躯搪讪拧肱瞄枸棠楷楞樟秽荼荽痢烙黛鞅蝠癞飒藜茉蛀谗躇踌躏乓坤坍颇磊蹼韩娜诘唠' +
  '咚唉熄嗝噩倌崛卉猾曰碜畴韦幡馨怦惚懦惘弑拎捋挈掺撂绥掳獭晰蹒桔梧痣沌绎澳煌熨琢瞩舀趾鞠郑驿镶遛饪沏哩噜咙嗡唆拄啥哟咦呸咧嘿哇嗨哼呵呀喔噢嗯哦咱甭聆惦茸撅蔫扛擀熘炝涮焖煸烩卤剁捻摁掰撬撮摞拴捆');
const CLASSICAL = /[之乎焉矣兮哉曰吾汝尔孰岂弗勿乃亦尚]/;

export interface SemanticInput { word: string; pinyin: string; english: string; isChengyu: boolean; familiarity: number; rank: number | null }
export interface SemanticDifficulty { group: 'beginner' | 'intermediate' | 'advanced'; reason: string; practice: boolean; reviewed?: boolean; level?: number }

const BEGINNER_BELOW = 2.75;
const ADVANCED_FROM = 5.85;
const groupOf = (score: number): SemanticDifficulty['group'] => (score < BEGINNER_BELOW ? 'beginner' : score < ADVANCED_FROM ? 'intermediate' : 'advanced');

/** The rules alone, without the words judged one by one */
function judgeByRules(x: SemanticInput): SemanticDifficulty & { score: number } {
  const size = [...x.word].length;
  const familiarity = Number.isFinite(x.familiarity) ? clamp(x.familiarity, 0, 1) : 0.6;
  // What the characters ask for: 0 known early, 1 a little later, 1.8 late but modern, 2.6 rare or bookish. The measured familiarity only fine-tunes this.
  const chars = [...x.word].filter(c => /\p{Script=Han}/u.test(c));
  const loads: number[] = chars.map(c => (FIRST_CHARACTERS.has(c) ? 0 : NEXT_CHARACTERS.has(c) ? 1 : LATE_CHARACTERS.has(c) ? 1.8 : 2.6));
  const load = loads.length ? loads.reduce((n, l) => n + l, 0) / loads.length : 0.5;
  const rare = loads.filter(l => l > 1).length, bookChars = loads.filter(l => l > 2).length, later = loads.filter(l => l === 1).length;
  const bookish = size > 1 && size < 5 ? chars.filter(c => BOOKISH.has(c)).length : 0;
  const opacity = clamp((load - 0.5) * 1.05, -0.4, 1.7) + clamp((0.74 - familiarity) * 0.5, -0.12, 0.25);
  const senses = sensesOf(x.english);
  const first = senses[0] ?? { text: '', labels: '' };
  const all = x.english;
  const coarse = COARSE.test(all);
  const done = (score: number, reason: string, practice: boolean) => ({ group: groupOf(score), reason, practice: practice && !coarse, score });

  // Only a pointer to another form: nothing is said about the meaning, so the characters decide
  const pointer = /^(\([^)]*\)\s*)?(see( also)?|(erhua |old |archaic |Japanese |Taiwan |nonstandard )?variant of|old form of|same as|equivalent to|also written|abbr\. (for|of)|contraction of|short for)\b/i;
  const isPointer = pointer.test(x.english) && senses.every(s => pointer.test(s.text) || !/[a-z]{3}/.test(s.text));
  if (isPointer && !/^abbr/i.test(x.english)) return done(4.1 + opacity * 1.6 + (/old|archaic/i.test(all) ? 1.6 : 0) + (/^[A-Z]/.test(x.pinyin) ? 0.9 : 0), 'variant-form', false);

  if (/^[A-Z]/.test(x.pinyin) && !x.isChengyu) {
    const rule = NAMES.find(([test]) => test.test(all));
    const code = rule?.[1] ?? 'name';
    let score = (rule?.[2] ?? 5.4) + opacity * 1.1;
    // The last character says what it is (…县, …大学, …语): easier than a bare name, unless the characters themselves are rare
    if (/(县|区|市|省|镇|乡|村|州|岛|山|河|江|湖|海|洋|湾|港|路|街|站|寺|桥|大学|学院|银行|公司|语|文|人|族|菜|节|国|洲|报|社|会|党|军|法|战争)$/.test(x.word) && size > 2) score -= 0.45;
    else if (size >= 4 && familiarity < 0.8) score += 0.4;   // a long transcription such as 毕尼奥夫
    if (x.rank !== null) score -= x.rank < 3000 ? 0.8 : 0.4;
    return done(score, code, false);
  }

  // The senses: the first one counts most, an easier second or third one helps a little
  const judged = senses.slice(0, 4).map(s => {
    const figurative = /\bfig\.\s*(.*)$/.exec(s.text)?.[1];
    return demandOf((figurative && figurative.length > 3 ? figurative : s.text).replace(/\b(lit|fig|esp|abbr|etc|i\.e|e\.g)\b\.?/g, ' '));
  });
  const easiest = Math.min(...judged.map((d, i) => d.value + [0, 0.45, 0.9, 1.2][i]));
  const demand = judged.length ? 0.6 * easiest + 0.4 * (judged.reduce((n, d) => n + d.value, 0) / judged.length) : 4;

  const parts: [code: string, plus: number][] = [];
  const labels = first.labels;
  const everyLabel = senses.length > 0 && senses.every(s => s.labels) ? senses.map(s => s.labels).join(' | ') : labels;
  for (const [test, code, plus] of REGISTERS) if (test.test(labels) || (senses.length > 1 && senses.every(s => test.test(s.labels)))) { parts.push([code, plus]); break; }
  if (!parts.length && /\b(in (former|ancient) times|in ancient China|imperial|feudal|dynasty|dynasties|of old)\b/i.test(first.text + ' ' + labels)) parts.push(['historical', 1.3]);
  for (const [test, code, plus] of FIELDS) if (test.test(everyLabel)) { parts.push([code, plus]); break; }
  if (EXPLAINED_NAME.test(labels) && !parts.some(([c]) => c === 'species') && /\b[A-Z][a-z]{3,} [a-z]{3,}\b/.test(labels) && !/\b(Chinese|Japanese|Hong|Buddhist|Internet|Beijing|Taiwan)\b/.test(labels)) parts.push(['species', 0.9]);

  const idiom = x.isChengyu || /\b(idiom|proverb|saying)\b/i.test(all);
  const figurative = /\blit\./.test(all) || /\bfig\./.test(all);
  if (idiom) {
    const source = /\b(from|Analects|Mencius|Laozi|Zhuangzi|Confucius|Book of|classic|Shijing|Shiji|Records|allusion|story|poem)\b/.test(all) && /\b(Analects|Mencius|Laozi|Zhuangzi|Book|poem|allusion|Records|story of|Han|Tang|Song|Jin|Qi|Chu|Zhou)\b/.test(all);
    let score = 5.05 + (demand - 3) * 0.42 + opacity * 1.15 + (figurative ? 0.35 : 0) + (source ? 0.9 : 0) + (CLASSICAL.test(x.word) ? 0.3 : 0) + (size > 4 ? 0.35 : 0) + (x.isChengyu ? 0 : 0.1);
    for (const [code, plus] of parts) if (code === 'archaic' || code === 'literary') score += plus * 0.4;
    if (x.rank !== null) score -= 0.3;
    if (bookChars > 0) score = Math.max(score, ADVANCED_FROM + 0.05);   // 北叟失马: a character learners meet nowhere else
    const code = source ? 'classical-allusion' : figurative ? 'figurative-idiom' : opacity > 0.5 ? 'opaque-idiom' : 'transparent-idiom';
    return done(Math.max(score, 3), code, size === 4 && !source && score < 6.4 && !parts.some(([c]) => c === 'archaic' || c === 'dialect' || c === 'historical'));
  }

  if (figurative && size > 1) parts.push(['figurative', 0.6]);
  if (/\b(particle|prefix|suffix|classifier|conjunction|auxiliary|interjection|bound form|measure word|preposition|onom)\b/i.test(first.text + labels) || /\bused (to|in|as|for|before|after|with)\b/.test(first.text)) parts.push(['grammar-or-bound', size === 1 ? 1 : 0.6]);
  const extra = parts.reduce((n, [, plus]) => n + plus, 0);
  let score = demand + opacity * (demand < 2.2 ? 0.85 : 1) + Math.min(extra, 3);
  if (size >= 5) score += 0.2;
  if (size === 1) score += 0.5;   // one character on its own is often literary or only a part of words
  if (HEADS.test(x.word) && size > 1 && size < 5 && rare === 0) score -= demand >= 4.2 ? 0.7 : 0.25;
  if (x.rank !== null) score -= x.rank < 3000 ? 0.4 : 0.2;

  score += Math.min(bookish, 2) * 0.35;

  const plain = demand < 2.75 && extra === 0 && bookish === 0 && !/\b(esp|usu|fig|lit)\./.test(first.text);
  // A thing one can point at (梳子, 雨衣, 玉米) stays early although one of its characters comes later
  const concrete = plain && THINGS.test(x.word) && size > 1 && size < 4 && bookChars === 0 && load <= 1.05 && !/^\s*(to|be) /.test(first.text) && first.labels === '' && (judged[0]?.n ?? 9) <= 2 && demand < 2.35 && easiest <= 2.1;
  const early = rare === 0 && later <= (demand < 1.7 && size > 1 ? 1 : 0) && size <= (demand < 1.7 ? 4 : 3);
  const group: SemanticDifficulty['group'] = (score < BEGINNER_WORD && plain && early) || (score < 2.6 && concrete) ? 'beginner' : score < ADVANCED_WORD ? 'intermediate' : 'advanced';
  const top = [...parts].sort((p, q) => q[1] - p[1])[0];
  const topic = TOPICS.find(([test]) => test.test(first.text))?.[1] ?? TOPICS.find(([test]) => test.test(all))?.[1];
  const technical = (judged[0]?.unknown ?? 0) > 0 && demand >= 4.6;
  const reason = group === 'beginner' ? (demand < 1.7 ? 'everyday' : 'daily-life')
    : top && top[1] >= 0.5 ? top[0]
      : (technical || group === 'advanced') && topic ? topic
        : technical ? (/^\s*to /.test(first.text) ? 'specific-action' : 'specific-term')
        : group === 'advanced' ? (rare > 0 && demand < 4.2 ? 'rare-characters' : 'demanding-concept')
          : rare > 0 ? 'known-idea-new-characters' : demand < 2.75 ? 'daily-life' : demand < 3.7 ? 'practical' : demand < 4.6 ? 'general' : 'abstract-but-transparent';
  const blocked = parts.some(([c]) => NOT_FOR_PRACTICE.has(c));
  const first3 = judged[0];
  const practice = !blocked && size > 1 && size < 5 && score < 5.7 && bookChars === 0 && !DATED.test(x.word) && (familiarity > 0.2 || demand < 3) && (first3?.unknown ?? 1) === 0 && (first3?.n ?? 9) < 7 && !/[A-Z][a-z]/.test(first.text) && !/^(\W*)(used|prefix|suffix|part of|a kind of)\b/.test(first.text);
  return { group, reason, practice: practice && !coarse, score };
}
const NOT_FOR_PRACTICE = new Set(['archaic', 'literary', 'historical', 'dialect', 'regional', 'species', 'chemistry', 'chinese-medicine', 'religion', 'grammar-or-bound', 'biology', 'linguistics', 'mathematics', 'science', 'craft']);
/** Characters that make a two- to four-character word sound like an old text unless it was judged by hand */
const DATED = /[之乎亦皆尔君吾勿莫岂此彼兮焉矣哉曰孰遂某乃厥俾]/;
/** Last characters that say what kind of thing, person or place it is */
const HEADS = /[机店员厂场站车师节票费学室馆院家片器具品业者人子头法期式性化率量力心楼桥路门窗灯纸笔书本信卡钱价水茶酒菜饭肉汤果鱼花树包箱袋盒瓶杯球衣服鞋帽部区市国会课题班权证表单图画歌曲舞剧影视网景讯链液糖粉油线管仪镜刀枪弹舰艇军兵]$/;
/** Last characters of things, places and people one can point at */
const THINGS = /[子机刀衣裤裙鞋帽袜果树瓜菜饭汤面饼糕糖茶水汁奶肉蛋鱼虾鸡鸭鹅牛羊猪狗猫马熊鼠鸟花草叶车船房门窗床桌椅凳柜架灯笔纸书包袋箱盒瓶杯碗盘盆壶桶锅巾枕毯帘镜表钟伞箸勺叉店馆园场站楼室厅吧街路桥山河湖海滩雨雪雷电手脚头脸眼耳鼻嘴牙腿肚肩背膀臂唇巴员师生客友童娃豆酱油醋盐酒冰球棋琴鼓笛牌票卡信照片画报网台屏塔]$/;
const BEGINNER_WORD = 1.7;
const ADVANCED_WORD = 5;


// ── Words judged one by one ───────────────────────────────────────────────────────────────────────────────

/**
 * Words I looked at one by one, by level 1–9: everyday use, learning value, register, abstraction, idiom and
 * transparency of the reading the game uses. This is an editorial estimate, not an official HSK level and not
 * taken from one. A star keeps a word out of training (odd, dated, bookish or rude), whatever its level.
 */
const JUDGED = [
  // 1
  `
  坐 累 雨 雪 鸡 鸟 妈 爸 哥 姐 爷爷 爸妈 看见 听见 见面 认得 早上好 下午好 晚上好 明天见 生日快乐 新年快乐 好朋友 小朋友 小妹妹 小弟弟 女的 男的 杯子 苹果汁 茶杯 喝酒 吃饱 吃完 唱歌 跳舞
  上山 下雪 打电话 买东西 星期几 几点 几个 几岁 一次 一家 哪儿 那儿 这儿 这天 那天 那时候 什么时候 怎么样 怎么办 干什么 没事 对不对 好不好 有没有 太好了 看病 出租车 公共汽车 飞机场 火车票
  电影票 小猫 小狗 大学生 中学生 女孩子 男孩子 小孩子 一点点 几天 几年 多大 多久 好多 好吃 天冷 桌子 中国人 汉语
  `,
  // 2
  `
  一会儿 跑 睡 渴 饿 饱 脸 胖 瘦 矮 慢 贵 甜 辣 脏 鞋 蛋 草 灯 窗 盐 牙 骑 醒 盘 碗 看看 看懂 听懂 走进 进来 进去 回去 坐下 站起来 站住 关上 送给 还给 借给 借钱 付钱 花钱 有钱
  有空 有人 有些人 有一点儿 有点儿 一下子 一个人 一对 一口气 半天 半年 半个 半小时 每月 每人 每个人 今晚 明晚 昨晚 今早 明早 月底 早点 晚点 中饭 天黑 天亮 大雨 小雨 晴天 雨天 冷天 暖和 冬衣
  雨衣 毛衣 衣柜 短裤 长裤 袜子 鼻子 鼻头 嘴巴 肚子 身子 脸蛋 手指头 左手 双手 右面 左面 前边 后边 里边 外边 里头 外头 前头 后头 上边 下边 向左拐 向右拐 过马路 骑车 坐车 坐电梯 车门 街上
  楼上 楼下 上楼 房门 窗子 床单 被子 台灯 桌球 电冰箱 发短信 打字 功课 课本 本子 日记本 生词 生词本 生字 铅笔 笔记本 试卷 考完 考题 考卷 放学 放假 放暑假 寒假 春假 教书 讲课 班上 同班 学友
  小学生 男生 孩子们 老人 老人家 老奶奶 老爷爷 老朋友 大哥 大姐 小妹 小弟 弟妹 阿姨 阿哥 阿妹 兄弟姐妹 母女 父女 母子 妻儿 客房 狗肉 鱼肉 牛肉面 鸡腿 鸡汤 肉汤 面包车 蛋炒饭 鸡蛋炒饭 水煮蛋
  茶叶蛋 煮饭 点餐 饭桌 餐桌 饭菜 酒杯 茶壶 刀叉 西瓜 梨子 橙汁 冰水 冷水 开水 凉水 自来水 白糖 红糖 糖果 甜味 白菜 生菜 菜场 菜市场 超级市场 小吃店 快餐店 快餐 花店 蓝天 白云 太阳光 星星
  月亮 小鸟 猴子 老虎 狮子 兔子 大象 鸭子 小鸡 公鸡 母鸡 小羊 动物园 花草 鲜花 绿树 红花 粉红色 紫色 淡蓝色 黑白 新年 生日卡 球赛 运动鞋 运动会 音乐会 好人 坏人 好事 好日子 不对 不太好
  不好说 不一样 没办法 没空儿 别说 再说 再一次 又一次 第一次 第二次 十几 二手 二手车 百万 好听 难看 难听 好学 难懂 难走 难过 快点 慢慢来 慢走 等一等 等一会 试一试 看一看 试试看 找不到 找钱
  听不见 看不见 听不到 用不着 洗碗 洗头 睡醒 休息室 感冒药 生气 送人 请客 请进 请坐 请问 欢迎光临 那边 这边 那种 这种 这位 哪些 怎么了 为什么 什么样 什么事 谁知道 这样子 那会儿 这会儿 这下子
  美国人 英国人 法国人 德国人 日本人 韩国人 法语 德语 日语 韩语 法文 日文 英文 外文 北京人 星期二 星期三 星期四 星期五 星期六 星期日 电影院 下个 数数 小路 难道 眼前 好在 看中 十位 笨人
  `,
  // 3
  `
  走开 睡懒觉 牙膏 肥皂 洗发水 梳子 镜子 锁 伞 皮鞋 皮包 手套 围巾 领带 大衣 衬衫 泳衣 内衣 短袜 戒指 手包 背包 汤圆 米线 粽子 月饼 炒面 炒菜 盖饭 番茄 胡萝卜 茄子 辣椒 青菜 蘑菇 玉米
  花生 大米 小麦 橘子 菠萝 樱桃 芒果 梨 果酱 饼干 零食 甜食 美食 叉子 盒子 袋子 箱子 笼子 盒饭 菜刀 买单 结账 零钱 零用钱 刷卡 信用卡 银行卡 打折 打扫 打针 打车 打的 打架 打火机 打喷嚏
  高烧 低烧 拉肚子 头晕 喝光 吃素 吃不下 减肥 发胖 跑鞋 散步 逛街 郊游 春游 旅行社 行李箱 地铁站 汽车站 候车室 停车场 堵车 红绿灯 人行道 十字路口 单行线 高速公路 售票员 售票口 门票 飞机票 订票
  买票 单人间 双人间 单人床 双人床 房卡 卧室 浴室 阳台 院子 天花板 墙角 书架 书桌 书柜 衣架 地毯 窗帘 枕头 毛毯 垃圾 垃圾桶 扫地 拖地 洗衣店 做客 做工 聊天 聊天儿 开玩笑 听说 听话 画画 画儿
  自拍 收音机 电视台 动画片 连续剧 球星 影星 导游 售货员 邮递员 理发师 理发 理发店 剪头发 科学家 数学家 同桌 同屋 室友 班长 班主任 毕业生 留学生 研究生 教学楼 图书馆 食堂 体育馆 实验室 办公楼
  写字楼 会议室 邮箱 信封 名片 年轻人 青年人 老年人 成年人 小孩儿 男士 小伙子 公公 外公 舅舅 姑姑 表哥 表姐 表弟 表妹 堂哥 孙女 双胞胎 独生女 独生子 单身 情人节 圣诞节 中秋节 端午节 元宵节
  教师节 国庆节 母亲节 父亲节 舞会 礼物 红包 气球 积木 下棋 小提琴 打雷 彩虹 乌云 阴天 多云 天气预报 零下 春夏秋冬 秋季 早春 深秋 日历 月历 工作日 从前 刚才 时间表 小时候 钟头 秒钟 本星期
  上个月 下个月 上星期 下星期 前年 后年 大前天 大后天 大后年 大前年 湖边 河边 山脚 山路 海鲜 金鱼 猫粮 狗粮 蚊子 苍蝇 蜜蜂 蚂蚁 小鼠 狼 长颈鹿 斑马 孔雀 乌龟 花生米 树叶 草地 种树 种花 浇水
  浇花 桃花 梅花 菊花 玫瑰花 向日葵 金色 银色 橙色 粉色 咖啡色 圆圈 三角形 正方形 长方形 加号 减号 句号 逗号 问号 课文 声调 笔画 听写 作文 笔记 答案 网课 网址 打印 关机 电子书 电子游戏
  电子邮箱 着急 难受 无聊 有意思 没意思 认真 懒 胆小 害羞 可怕 丑 帅 帅哥 高个子 长发 黑板 白板 粉笔 橡皮 尺子 剪刀 胶水 胶带 圆珠笔 钢笔 毛笔 纸张 纸杯 纸袋 纸巾 餐巾纸 卫生纸 塑料袋
  热水袋 热水瓶 冰块 加冰 冰冷 冰凉 热狗 汉堡包 比萨饼 三明治 薯条 炸鸡 爆米花 口香糖 糖醋鱼 糖醋肉 酸辣汤 鱼丸 咸鱼 瘦肉 汤面 方便面 凉面 早茶 下午茶 黄酒 干杯 喂 救命 加油 恭喜 恭喜发财
  祝贺 一路平安 一路顺风 好久不见 不好意思 没问题 打扰 麻烦 帮帮忙 交朋友 握手 点头 摇头 抬头 低头 回头 转身 站立 躺下 蹲下 赛跑 接力赛 赢 输 早退 旷课 逃课 跳级 考上 考中 留级 听课 备课
  补课 奖学金 赚钱 取钱 省钱 罚钱 罚款 花时间 节约 用完 卖完 买回 买房 房价 房租 租房 搬走 修车 坏了 丢 丢掉 扔掉 不见 不见了 还好 还有 也就是 就是说 看起来 看上去 看样子 听起来 想起来 一眼
  一方面 等候 大小便 上厕所 女厕 男厕 大部分 安静 老百姓 天天 时时 早就 早已 马上 赶快 赶紧 快要 正在 正好 差点儿 的确 真是的 说不定 对不上 对得起 了不起 来不及 来得及 忘不了 受不了 用得着
  没想到 想不到 半价 贵重 高跟鞋 牛仔裤 运动衫 运动服 校服 西服 晚礼服 太阳镜 围裙 布鞋 凉鞋 靴子 雨鞋 西班牙人 西班牙语 俄语 俄国人 俄罗斯人 意大利人 意大利语 意大利面 葡萄牙人 葡萄牙文 瑞士人
  荷兰语 瑞典人 希腊语 新西兰 北美洲 南美洲 印度人 越南语 越南文 泰语 泰文 内蒙古 天安门 泰山 颐和园 天坛 鸟巢 清明节 广东话 粤语 普通话 太平洋 大西洋 地中海 太阳系 排队 种地 信纸 床边 单打
  雨具 歌儿 干活 奶汁* 单张 片儿 大姨 大娘 对岸 考过 大三 影子 奔跑 糖水 客气 汤包 猫儿 鸟屋 李子 李树 表兄 船家 稻子 稻田 绿灯 小摊 毛驴 雨点 上菜 牧人 衣料 茶会 稿子 顾客
  `,
  // 4
  `
  签证 看不起 黄山 华山 峨眉山 长江三峡 兵马俑 布达拉宫 外滩 王府井 南极洲 北冰洋 印度洋 喜马拉雅山 珠穆朗玛峰 重阳节 万圣节 复活节 感恩节 平安夜 除夕 世界杯 联合国 欧元 美元 英镑 日元 港币 港元
  基督教 天主教 伊斯兰教 道教 老子 毛泽东 孙中山 李白 鲁迅 西游记 红楼梦 水浒传 三国演义 孙悟空 猪八戒 唐僧 花木兰 西施 嫦娥 牛郎 织女 汉族 藏族 蒙古族 维吾尔族 回族 满族 壮族 苗族 汉堡王
  麦当劳 肯德基 星巴克 百事可乐 必胜客 奔驰 宝马 大众汽车 奥迪 丰田 苹果公司 微软 谷歌 脸书 腾讯 阿里巴巴 京东 华为 小米 清华大学 北京大学 复旦大学 哈佛大学 牛津大学 水星 银河系 上当 下厨 下架
  上床 上船 下酒菜 不必 不佳 不忍心 不得不 不由得 不中用 世间 串门 丸子 久等 乳汁 干果 干洗 了结 事由 些许 交友 亮光 人造 今次 付费 付现 任课 休想 休市 低脂 作息 作答 信件 个头 倒车 候诊
  借出 假日 做生意 停工 停课 侧面 偶数 单数 双数 元旦 充值 光年 内裤 全班 全天 两端 公开信 公牛 冒雨 冬运会 冷淡 冷饮 冷菜 冷餐 冻肉 出勤 出诊 出游 刷题 前台 剩菜 剩饭 加班费 加时 力气
  助跑 动脑筋 包场 化妆品 化装 北极熊 十字架 午休 午睡 印章 反问 叫早 叫醒 名牌 名酒 名胜古迹 向往 吹牛 吹风机 问路 喂养 嘴唇 四季 地下室 坐班 填空 填表 外国语 外星人 多媒体 夜市 夜景 夜校
  夜空 大巴 大葱 大使馆 大学城 大声 失眠 失恋 女强人 女警 好奇心 好记 好话 如厕 字数 学时 学分 安慰 安逸 客服 家常菜 家长会 家用电器 寒冬 小费 小声 小看 小说家 尿布 山歌 山水画 工作服 工作餐
  左撇子 市中心 郊区 布娃娃 帮手 平底锅 年历 年画 年夜饭 幸会 幼儿园 广告牌 开店 开水壶 开演 开车人 开花 开夜车 当心 录取 影院 微波炉 微风 微笑 心事 心里话 忙不过来 快餐部 快活 恋歌 情歌 情侣
  感想 慢性病 打扮 打工人 打折扣 打瞌睡 打招呼 打耳光 打雪仗 打拼 打酱油 扫描 扫把 抄写 抬起 抽屉 拉链 拥抱 挂号信 拜年 拼图 指甲刀 指南针 按时 按摩 接机 握住 摄像头 摄影师 摩托车 操心 收据
  收银台 收银员 敬酒 散会 数码相机 整天 文具 文具店 新手 新闻网 方向盘 旅行团 旅馆 旅游景点 日用品 旧货市场 早市 时髦 时刻表 明信片 星座 晒太阳 晒黑 晕车 晕船 暖气 更衣室 有益 有礼貌 望远镜
  木船 本地人 本事 杯具* 果树 果园 染发 校花 桥头 梦见 棉花糖 棉衣 椅背 步行街 正方向 反面 死机 毕业典礼 每当 比分 民歌 水费 水龙头 泡茶 泡面 泡澡 洗衣粉 洗衣房 流行音乐 流鼻涕 流血 流泪
  测验 海报 海盐 海运 消防车 消防员 游戏机 湿 满月 滑倒 火柴 灯笼 烟花 烤肉 热销 熟人 牛排 牛角包 牙线 牙科 牛市 特产 特价 狗屎 猜谜 班车 班机 球鞋 生活费 用餐 甩卖 电动车 电源 电线 男子汉
  画展 留言 病假 病床 痛苦 登机 登机牌 登机口 白领 蓝领 百分之百 盲人 直飞 省会 看不惯 眼药水 眼皮 睡袋 知己 短片 石头 硬盘 磁带 神经病 福气 离家出走 秋千 秒表 积雪 空位 穿戴 窗口 笑脸
  笑嘻嘻 笔试 口试 简体字 繁体字 算账 管理员 米粉 粗心 细心 精彩 糖葫芦 素食 素食者 纪念品 纪念日 纯净水 线上 练字 结冰 绕口令 继父 继母 绿豆 网吧 网店 网警 罐头 美术馆 美甲 美容院 美貌
  美食家 美食街 羊奶 羽绒服 老司机 老头子 老太婆 老样子 老花镜 考生 耳环 聋人 肉馅 肌肉 胃口 胃疼 背包客 背诵 胡子 胶卷 脱鞋 脱下 脸红 脾气 自习 自动售货机 自动取款机 自助餐 自学 自我介绍
  自由行 自私 自豪 自言自语 舅妈 航空公司 船票 色拉 节食 节假日 芹菜 菠菜 花盆 花瓶 花粉 花茶 花菜 花椒 花色 草原 草帽 茶具 菜谱 落叶 葱 蒜 葡萄干 蒸 蒸饺 薄荷 蛋黄 蜂蜜 行人 表格 衣帽间
  补习班 裁缝 西装 西药 中医 西医 见面会 试衣间 试穿 语文 说明书 请帖 请假条 调味料 谜语 谢幕 豆芽 豆沙 负责人 财神 购物车 购物中心 购物袋 贵宾 赏月 超速 超重 跟踪 路人 路灯 跳伞 跳槽 跳水
  跳蚤市场 身份证 身材 身高 车祸 车牌 车费 轮椅 轻松 轻轻 迷路 迷人 退票 退货 退房 退钱 送货 送信 送行 通知书 速溶咖啡 造句 遥控器 避暑 邮政编码 邮寄 酒鬼 酱油 醋 银牌 铜牌 针线 钢琴家 钱币
  铃声 长假 长途汽车 长途电话 门卡 门牌 闹钟 闹鬼 问候 闲聊 防晒霜 防水 阅览室 阴凉 降价 降温 随便 隐形眼镜 隔壁 难忘 零花钱 零度 雪人 雪花 雾 雾霾 青少年 面子 面膜 面条儿 音响 顺便 预习
  复习 预报 预订 题目 颜料 风筝 风扇 电风扇 飞碟 餐具 香水 香肠 香菜 香菇 香烟 马桶 马戏 马戏团 骑马 骗人 骗子 高中生 高峰期 高手 高档 高铁 鬼故事 魔术 魔术师 鱼缸 鱼钩 鲜奶 鲜美 鸟笼
  鸡尾酒 麻婆豆腐 麻辣 麻辣烫 黑客 黑眼圈 黑社会 默写 鼓掌 鼻涕 龙舟 龙虾 赛龙舟 小龙虾 一旁 今晨 他国 令堂* 以本人名* 个把 块头 名角 全向 双侧 侧门 倒班 偏高 减速 叫道 右首 名医 向着 口角
  只见 号外 哭丧脸 国字脸 大头照 大块头 好使 好球 守门员 平视 年轻力壮 开印 开卷 当街 忙活 怎的* 快转 急眼 恩师 手球 打表 打早* 拨空 指头 掌灯 搭话 放飞 旁门 是日* 晨星 照明 照亮 照看
  独脚跳 班草 班花 生手 男篮 男双 女双 男单 女单 白搭 白热化 目送 直视 看顾 礼拜天 肉类 花斑 行李房 设色* 走动 路考 跨年 轻食 轻快 辣妈 边窗 近海 递给 重听 重名 银发 长年 长夜 预试 高热
  高寒 小两口 口气 打包票 门市 门童 前叉 后腰 身后 湿巾 天梯 凉拌 住校 棕黑 纪委* 平底 椰汁 冰糕 抽出 辈子 糟糕 导线 面汤 道谢 拳头 微微 秋游 钢板 架子 锯子 掉下 赚得 水母 滚蛋 头道 车流
  整夜 接吻 铁丝 满面 退款 瓢虫 科长 提早 恼火 吓坏 徒弟 粗细 详情 泪滴 本文 时钟 大坝 邮筒 匆忙 孕妇 广电 借宿 车轮 大便 门首 遥远 假腿 烟卷 顺滑 成天 夜半 深夜 单单 跟上 酒水 向后 偏食
  翻倍 点歌 耳洞 清脆 扭头 插嘴 漆黑 壁灯 笔直 打散 灯罩 闯进 米粒 心跳 蜂糕 缆车 横穿 睁开 光标 长辈 脚底 鲤鱼 阵雨 被单 季度 护卫 落日 蓝莓 鸡娃 纸片 角球 酸甜 平白 金银 平凡 生姜 笼头
  洞口 斜边 秃头 脸颊 面颊 谈论 漫游 鱼蛋 赠送 烤焦 简陋 数周 每夜 抽奖 罐车 拉杆 吹散 姑婆 游园 牛棚 虾干 画笔 老鹰 帮子 后座 奇数 直角 衣橱 飞舟 雄鸡 美味 碰到 纵火 每逢 挂钟 昨夜 蜜糖
  脸庞 腹泻 病历 画师 飘落 烟灰 猫娘* 话费 帅气 教本 不穷 赢球 糖醋 面色 警铃 清扫 小项 座钟 金钱 钞票 相貌 课间 乳母 点火 猿猴 药瓶 飞越 香橙 鸡丁 餐巾 白银 顶棚 锤子 贴士 背对 表针
  大骂 圆孔 松仁 帘子 茶缸 眼球 生吃 吃白食 偷偷 足迹 遮盖 听筒 半蹲 走近 起子 高估 果农 水塘 前额 年岁 走样 烧红 一夜情* 三两 下唇 乘机 二来 仙子 伤员 使出 倒空 出自 做爱* 册子 劳作
  化作 半响 合上 外场 外海 外院 压低 大吃 奶音 好办 定做 对望 导师 小指 就着 就近 市集 帖子 平方 平直 待会 后厨 悠着 成组 房主 扣肉 拿出 折椅 放线 放工 教课 断腿 朝前 校草 水下 河马 沙画
  泪花 深山 浪头 清茶 争气 片子 片中 瓦片 甜言 砂子 秋叶 红心 结出 花光 蟹肉 起立 轰走 长肉 难记 长得 七十年代 六十年代 每分每秒 暑期学校 跟不上 我这儿
  `,
  // 5
  `
  下岗 舍不得 旗袍 秦朝 隋朝 秦始皇 武则天 成吉思汗 诸葛亮 曹操 刘备 张飞 项羽 刘邦 孟子 庄子 司马迁 屈原 苏轼 李清照 白居易 王维 圆明园 莫高窟 龙门石窟 少林寺 丝绸之路 黄土高原 青藏高原
  塔里木盆地 长白山 五台山 九寨沟 张家界 丽江 银川 贵阳 海口 合肥 郑州 太原 石家庄 绍兴 开封 沙特阿拉伯 阿富汗 巴基斯坦 尼泊尔 老挝 肯尼亚 摩洛哥 埃塞俄比亚 尼日利亚 撒哈拉沙漠 尼罗河 亚马孙河
  多瑙河 莱茵河 塞纳河 富士山 莎士比亚 莫扎特 牛顿 达尔文 毕加索 梵高 歌德 白雪公主 灰姑娘 小红帽 古兰经 释迦牟尼 观音 文化大革命 改革开放 长征 抗日战争 鸦片战争 第二次世界大战 第一次世界大战
  辛亥革命 五四运动 领养 上年纪 上门 上瘾 不得已 不亚于 不下 不二价 不知不觉 不经意 不耐烦 不像话 不得了 不景气 专业人士 主人公 主持人 主题曲 配角 丰富多彩 临时工 久远 书法家 书面语 二手烟 二手房
  交通工具 交通警察 交响乐 亲吻 亲眼 亲手 人行横道 人际关系 人情味 从容 代沟 代课 令人 任性 休学 优惠券 优点 优酷 传真 传真机 传染病 伴郎 伴娘 低碳 体温计 体贴 作弊 便利店 保姆 保暖 保重
  保险柜 保修 保洁 保质期 信用 倒霉 倒计时 倒立 借书证 健忘 健谈 偷懒 偷看 偷听 催 傻瓜 像样 元宵 光盘 光头 免税 免疫力 儿歌 入场券 入睡 入住 全力以赴 全家福 公文包 公用电话 公益 公务员 养老
  养老院 冒牌货 冒充 农村 冰雹 冷笑 净化 出汗 出版社 出差 出丑 出洋相 出气 分开 分数线 初学者 初恋 创造力 别扭 刮胡子 刮胡刀 刻苦 剪纸 剪彩 副作用 力所能及 加油站 加盟店 助人为乐 动手 动听
  动身 动作片 勇气 勤劳 包容 化验 升职 贬值 单亲家庭 卖弄 卧铺 厕纸 厨艺 厨具 双休日 双方 双向 双赢 反悔 发抖 发明家 发票 发誓 发福 发货 发霉 取暖 受骗 受欢迎 变心 变质 口红 口渴 古典音乐
  古装剧 叫好 吃亏 吃力 吃苦 吃醋 合影 合租 合身 合算 吉祥物 同性恋 同龄人 名副其实 后备箱 后果 吓一跳 吵架 吸引力 吸尘器 听诊器 周到 周游世界 味精 响亮 售后服务 售价 啃老族 善于 喜事 喜糖
  喜酒 回放 回头客 回收站 因特网 因此 固定电话 国际象棋 国家队 团员 土豪 在线 天堂 地球仪 坚果 垃圾食品 培训班 填写 墨水 墨镜 复印 复印机 夏令营 外交官 外向 内向 外币 外貌 外行 内行 多亏 多余
  多元化 大方 大惊小怪 大款 大手大脚 大自然 大雾 太空人 奖状 奢侈品 女婿 媳妇 儿媳妇 奶粉 奶瓶 好客 好转 如意 妇女节 妻管严 委屈 婚纱 存款 孤儿 孤儿院 学历 安全带 安全帽 实习生 实话 宵夜 夜宵
  家庭主妇 家务活 家教 宿命 富二代 寂寞 导盲犬 小偷 小气 小白脸 小贩 小道消息 少数民族 尽力 居然 屈服 展览馆 山谷 工具箱 巧合 帐篷 带路 干净利落 干脆 平静 幸运儿 广场舞 应聘 庙会 废话 废纸
  延期 建筑师 开幕式 开朗 开胃 开药 开锁 异地恋 弄坏 录像 录音机 录用 征求 律师事务所 心灵 心疼 心脏病 心算 忍不住 忍耐 性骚扰 恐怖片 恶作剧 想念 想家 想象 想象力 感兴趣 感恩 感激 慌张 懒得
  懒惰 成为 户外 户口 房产证 手机壳 手电筒 手续 手续费 手语 打交道 打仗 打哈欠 打嗝 打呼噜 打官司 打鼾 打听 打赌 打盹 打猎 打赏 打鼓 执照 把握 投诉 投资者 抓紧 折磨 护身符 报警 报销 抱怨
  押金 拐弯 招牌菜 拼命 拿手菜 拿手 指纹 挑食 挑剔 挤牙膏 挨打 挨骂 换钱 换位思考 掌声 排练 排骨 探亲 推销 推销员 插头 插座 插队 插花 搬运工 摆放 摇滚乐 摇篮曲 摔倒 摔跤 摔破 撒谎 撒娇 撞车
  支付宝 支票 改正 改行 放心 救生圈 救生衣 教训 敲门 散心 文件夹 断网 新娘 新郎 新潮 旅费 无线电 无所谓 无奈 日程 日程表 早恋 早熟 时装 昏倒 春联 春卷 春节联欢晚会 显示器 智力 智能手机 暗恋
  曲子 更年期 替补 月光族 月经 有助于 有害无益 期待 木偶 木头 未婚夫 未婚妻 杂志社 极其 果冻 柔软 标点 标点符号 核桃 格外 桑拿 梦话 梳妆台 棒棒糖 楼主 模特 橡皮筋 橡皮泥 歌唱家 止痛药 正能量
  毅力 毒蛇 毛线 民宿 气氛 水土不服 水彩画 水族馆 汤匙 汽水 沉默 油条 油漆 油腻 油炸 泡菜 泳池 洗发露 洗手液 洗洁精 洗碗机 活该 流利 流浪狗 流氓 海绵 海龟 消毒 消费者 消防 涂改液 淋浴 淘气
  混血儿 清洁工 清淡 渔民 滑梯 演唱会 火鸡 灰尘 灰心 炒股 炒鱿鱼 烘干机 烟灰缸 烤箱 热水器 热恋 煎蛋 熬夜 熨斗 熟练 燕子 爱护 爱好者 爱情片 爱面子 父爱 母爱 牙签 牛奶糖 牛郎织女 牧羊犬 犯人
  犯错 狂欢节 独生 玫瑰 环保 现代化 珍惜 珠宝 球拍 理财 理由 瓶颈 甜言蜜语 生肖 用功 甲骨文 申请表 画廊 画像 留恋 疲劳 疲倦 痛快 瘾 登录 登记表 白痴 白日梦 百科全书 皱纹 盆栽 监控 盲目
  直升机 相处 相亲 相册 相声 省略号 看热闹 看守 看重 眉毛 眨眼 着凉 着火 睡午觉 睫毛 睫毛膏 知足 短处 长处 砍价 讨价还价 硬件 礼貌 祖国 神仙 离不开 私立 租金 秩序 稀饭 空姐 空少 穿越剧 窗台
  童话故事 笑容 笑星 笨蛋 笨手笨脚 签字 签名 简化字 粗心大意 粗鲁 糊涂 紧急 纪录片 纪律 纪念馆 纱布 纹身 纽扣 线索 终身 经济舱 头等舱 结实 结论 绳子 绷带 编织 缘分 罪犯 羡慕 翅膀 耐心 耳光
  耳塞 联欢会 肉丸 胃病 胆固醇 胆子 胶囊 胸口 胸罩 能干 脂肪 脆弱 脏话 脑子 脖子 脚步 脱发 脱水 腰带 自信 自信心 自动扶梯 自恋 自拍杆 自由自在 自觉 自驾游 舍得 舞蹈家 舞厅 艺术家 艺术品 芝麻
  芝士 花花公子 花心 花言巧语 苦瓜 英雄救美 茅台 茶道 荣幸 营业员 落汤鸡 葡萄牙语 蓝图 薪水 虚心 虫子 虾 蜗牛 蜘蛛侠 蜡笔 蝙蝠 蝙蝠侠 蟑螂 街舞 街头 衣食住行 补贴 被动 裸体 裤腰带 西餐 中餐
  警察局 派出所 计算器 讨厌 证书 诈骗 诚恳 话筒 误会 误解 说谎 调皮 谈恋爱 谚语 豪宅 贪吃 贪心 贫穷 贴纸 贺卡 贿赂 赌博 赌场 赞美 赞成 赞扬 走后门 走红 起哄 起跑线 越野车 趋势 跑步机 跑龙套
  跟屁虫 路过 踢踏舞 踩 蹦极 身体检查 躲猫猫 捉迷藏 车库 软卧 硬卧 硬座 软座 转学 转账 轮流 轮胎 软弱 辅导员 辅导班 过期 过瘾 过奖 迎接 运气 远视 还款 连环画 迷你裙 追星族 退步 退学 退伍
  逃跑 选修课 必修课 通货膨胀 速冻 遗憾 遛狗 避孕 避孕药 邀请函 那达慕 郁闷 郁金香 酒后驾车 酒驾 醉酒驾车 酒窝 酱 野餐 野营 露营 野生动物 金字塔 钓鱼 链接 锁门 长寿 门铃 闪婚 闪光灯 问卷 防晒
  防火墙 防盗门 陌生 陌生人 陪伴 陪同 随意 随时 隐瞒 隔夜 难为情 难民 难题 集市 集邮 雪糕 雷阵雨 面试官 面熟 面具 面对面 音乐家 音乐剧 音箱 顽皮 项链 颁奖 风味 风水 飘 飞行员 食欲 饥饿 首饰
  香港脚 香槟 骂人 骄傲 验光 验血 骨灰 骨科 高峰 高血压 高考 鬼屋 鬼脸 魔鬼 鱿鱼 鲨鱼 鲸鱼 鳄鱼 鸡冠花 鸡毛 鸡皮疙瘩 鸦片 鸽子 鹦鹉 鹰 麦克风 麻将 麻木 麻袋 麻醉 黄金周 黄油 黎明 黑手党
  黑暗 鼻炎 鼻音 鼻梁 龋齿 龙卷风 龙井茶 愚人节 光棍节 七夕 腊八粥 腊肉 一如 一经 一总 一览表 三光* 上议院 下议院 世交 世相 中意 主公* 久长 乘风 九成 事事 云云 人丁 人海 人头 代考 任便*
  任情* 低帮 作乐 佳人 佳丽 来华 修业 偏门 元配 光影 儿戏 充数 先人 内情 公室 共事 具名 冠名 出借 出山 出没 出猎 出言 切近 别有 刊发 力争 助益 动口 动气 务请 半截 半白 半百 原配 反思
  叔公 叔婆 受看 只不过 召见 各人 合十 合眼 同窗 名下 周身 哥儿 商号 善用 喝高 四下 四起 回春 回路 回返 圆月 在读 坐果 填房 夜以继日 天色 天时 失期 奔月 如期 妆容 学人 学级 宅院 安歇 安身
  客梯 家传 家公 家子 寄放 寻味 对口 对答 小可* 小视 尾期 局外 居室 届时 屋面 工整 己方 巴望 布下 平复 年事 年华 年迈 幼妹 彼时 往外 待见 得便 得色 心得 心思 心房 心机 心眼 心酸 怀有
  惯家* 悲酸 情急 情知 惠书* 意态 扫视 承当 抑或 抱病 持平 损友 搁笔 散学 整日 文员 文理 旋里* 日没 时节 时下 时序 晨昏 暗想 更次 有情 有请 本处 条案 桃色 次女 歇业 歇手 毫发 气宇 浅易
  浑家* 清水 满心 渴望 游水 熊市 物色 特写 独院 疏果 目击 目下 相向 省视 睡乡 短命 积年 稍早 空身 立足 笑语 答疑 粗语 素手 紫气 经销 结交 结纳 绿水 缓气 总线 群山 耳目 聚头 背运 胜诉
  自来 自问 自修 舞动 般乐* 良人* 良友 良马 色酒* 花期 落笔 落脚 落跑 蜜语 表里 言说 订出 讨海 试行 话别 语种 谋得 谋面 识货 贤内助 赶走 起眼 趋冷 踏雪 身家 身处 转体 逐日 逐走 递补
  通人 连书 进价 进出境 运思 运笔 遍体 金秋 长谈 阴云 附身 雪白 面授 面影 面颜 顶用 飘舞 饱学 驶往 高企 高起 鸟人* 鱼水 点补* 一见倾心 离家别井 天候 夏令时 公开化 公车 临了 临行 临街 胡同
  惰性 节能 挤满 磁盘 熟食 彩印 吓跑 农房 崭新 亿万 透露 单程 转机 花枝 眼力 致使 裤带 妙品 游街 中年 挂图 沙盘 绒毛 环幕 版图 中彩 过少 信筒 敬佩 约莫 坦言 离异 犯愁 翘班 漂移 综艺 遮挡
  放走 劝导 敌害 绝不 厌烦 撕破 夹角 武艺 行礼 宜人 优雅 踏进 题词 让球 摆设 渔具 费力 票选 可贵 提箱 涂层 口福 抛出 裂痕 交心 旅社 假充 偏要 名著 变老 炉边 责怪 求人 客满 究竟 纠正 任用
  问事 迈向 祥和 淹死 查缉 汉子 染料 粉饰 战机 选入 退落 野果 长短 车位 列举 质朴 安于 其一 站岗 临别 来头 起因 旁观 亮出 学好 唇印 事端 补血 平整 甥女 大器 等价 瓜菜 特急 半场 烈士 摸黑
  网管 比率 闹事 作秀 金币 下马 谜面 凑成 全民 通俗 返乡 阻塞 敢于 误判 不倦 轻盈 干嘛 麻布 绝育 怪样 低产 说中 发直 厚望 坐好 拿下 捣乱 景区 更动 开吃 忘词 编造 强弱 健儿 刀枪 谜题 沉闷
  追问 廉价 荒废 恩情 赤手 意欲 挂念 糊口 何况 狠毒 历险 混杂 研修 两边 小己* 显老 好气 付清 主厨 眼花 斥责 滑动 打量 顺路 名次 展列 重力 冰冻 命苦 试管 狂奔 石阶 大凡 地雷 铁罐 原野
  满眼 合著 跨境 专职 晒斑 解说 晚归 忘掉 使劲 网格 陪酒 管住 功夫茶 主将 没脸 踏实 限额 多种 网游 伤身 可敬 神通 卓越 对视 纤细 盘腿 雨林 紧盯 培训 解酒 养子 分租 高僧 功勋 成风 行距
  首届 试制 漆弹 胃癌 诗集 算了 审核 嗅觉 疏忽 转折 骨节 壮志 头功 断定 天灾 看倌 矿主 税金 退路 领航 灶眼 幽静 失常 吉庆 吓傻 荒草 念头 会否 查房 采集 可分 狭隘 尊贵 兴隆 救兵 真题 欢心
  估算 初犯 附注 反感 前部 后部 奇谈 花招 农忙 改期 冤情 说破 门脸 侦探 短文 县志 亲切 尽责 鼻塞 妄想 道具 扼要 有喜 闷热 领巾 大变 偿还 略微 某某 钟情 耳熟 归队 细看 表决 刚烈 试衣 抚摸
  穿梭 笨拙 打闹 瑰宝 感光 调度 拦路 露出 私信 珍爱 个税 请示 径直 商贸 测算 山沟 裁决 混入 饶命 改天 率直 试读 算计 无私 要紧 抓贼 天神 秘方 慈母 阴间 罩衣 抢眼 吸住 伏击 拖欠 浅滩 摆满
  僻静 型号 转寄 敬礼 其三 热吻 觅食 初选 全员 归纳 苦苦 不公 临界 认生 摘取 妥当 花纹 芬芳 原处 小心眼 北纬 印花 劳务 条文 忧患 味觉 重担 正对 刺伤 相随 凤爪 病虫 烟斗 告捷 致信 沙漏
  深浅 焦急 欢悦* 预审 触觉 平淡 索赔 厚实 琐事 防盗 结盟 临危 质感 指望 出神 有形 吻戏 谎言 起草 分外 过时 救火 问津 有谱 乡亲 弦月 内存 冷房 清空 天价 浓香 外贸 惩处 商讨 忠实 相伴
  读数 抢答 开山 脱光 战栗 轻敌 虽说 低矮 递增 徒劳 滋生 陈说 恒久 扯住 赌徒 片场 量筒 稍许 耗尽 搂抱 缩水 修课 重算 艰辛 演变 挽力 程咬金* 逆境 费话 摔死 但愿 屏障 得了 奸官* 高额 所能
  永恒 埋伏 备料 用坏 介于 带队 钢轨 挡路 赛场 后妈 领略 拳王 复述 飞逝 摆明 品茶 尺码 勇于 礼让 隐秘 清白 过硬 预览 舰长 调理 清风 低于 让路 翻车 气炸 辞官 海警 骗术 迷糊 融资 单个
  座右铭 抽调 甘甜 伤势 湿滑 探秘 周旋 恼人 留守 凶器 寄予 异样 极点 中指 医治 丑陋 老路 借火 搅乱 父系 驾临 买醉 读物 追查 良知 取走 征文 达标 禁地 跟风 膳食 负担 私利 播发 庭外 表层
  远处 疼爱 祝寿 做官 聪颖 友军 审视 苦闷 隔天 领料 适量 铁锈 村长 惨案 倍感 俏皮 热食 进退 胜仗 悔过 好胜 慰问 翻盘 公德 圆满 冒失 御敌 警车 雄心 煤炉 驱邪 留职 繁琐 红颜 底座 控罪 喜讯
  肿大 书目 为何 原装 救护 险种 省电 滞销 躲藏 错乱 通融 争抢 莽撞 慈悲 侧影 巨幅 相间 有无 样样 助教 坟场 书签 命大 佳音 分异 成败 丑角 备考 断然 出息 牙龈 除开 便览 儿孙 炸掉 杂费 驶离
  缆绳 撩开 硬撑 水货 花布 耐性 彩头 参天 满怀 启运 含糊 悬疑 等闲 苦活 负心 盛名 前科 铲除 消沉 揭底 开征 轻抚 荣光 强队 繁星 重现 恶妇 强震 盗图 纯素 从众 异国 本源 根治 传唱 浓雾
  流水线 珍宝 难民营 盛传 野史 春汛 可巧 上风 下行 不亚 不善 不忍 中产 中听 丢手 低端 占线 偷空 刀背 助力 动卧 匣子 二奶* 口子 合家 同堂 单过 回单 回车 圆子 在先 坐定 大数 大龄 好比 宅子
  察看 对路 少来 尖子 就诊 底子 弯子 心劲 应门 我方 找头 授课 挂面 探家 放行 昨儿 晴好 有如 机房 次等 正向 正视 深知 墙根 物件 现房 现身 环路 瓦房 甜头 生人 生冷 用场 男星 留名 登月 发扬
  白日 尽是 看护 看开 稻草 立正 糊墙 红桃 美化 联机 听信 育有 自用 船身 良医 芋头 苦思 着装 药学 衣着 补办 里外 要好 见状 讨饭 貌美 买主 走味 近来 逐月 这般 通关 远行 镇子 镇静 开动 开阔
  关照 附送 青山 领子 头号 饱足 麦子 面点 找上门 瞧着办 奇异果 铁哥们 长记性 七老八十 黄片*
  `,
  // 6
  `
  九泉 不济 不特 乌龙 二流子 二道贩子 云层 人造革 出头鸟 出漏子 出乱子 出号* 光化学 八强 内里 冷战 分针 初文 力挺 北国 半载 半中腰 反面教员 名誉扫地 向背 国粹 圆寂 坐台 声训 夜总会 大气层
  大忙人 大有文章 大可不必 天年 天底下 妇道人家 学海无涯 守空房 宝地 小日本* 少奶奶 己见 当口 当世 市面上 往心里去 得不到 心动女* 忘本 忘八蛋* 怀古 思情 思恋 惊起 惊跳 成材 成器 打道回府
  投放市场 折半 折变 抽身 拜望 拾得 掌故 更始 更楼 月婆子 极目远望 殊色 水表 流别* 活物 渐次 炎夏 照面 独语句 玩阴的 理亏 理头 生就 甘味 界内球 疾步 白口铁 白皮书 绿皮书 祝发 端面 紧俏 置买
  置放 耳语 耳闻 背地里 自底向上 自顶向下 航运 船运 舒心 良田 著述 装束 要人 计分 试种 语族 说通 调教 质问 费时 赛程 走避 转手 迎头打击 运动病 逆风 遇险 那阵子 金石 长线 短线 间或 阳世 陈米
  闻人 闻悉 雄马 项上人头 首办 高歌 高帮 齐心 后进先出 复本 百里挑一 看走眼 看鸟人 放马过来 派上用场 片面 变电站 减计* 商铺 摸索 琢磨 岁末 步入 出台 出轨 出风头 占上风 卖关子 碰钉子 开绿灯
  吃软饭 吃闭门羹 炒冷饭 戴绿帽子 拍马屁 背黑锅 敲竹杠 泼冷水 穿小鞋 打退堂鼓 打圆场 唱反调 唱高调 钻空子 钻牛角尖 走过场 走弯路 走下坡路 磨洋工 耍花招 耍赖 耍脾气 摆架子 摆谱 挖墙脚 踢皮球 放鸽子
  掉链子 拖后腿 扯后腿 随大流 一刀切 一把手 一窝蜂 一锅粥 半瓶醋 铁饭碗 金饭碗 铁公鸡 纸老虎 替罪羊 替死鬼 墙头草 马后炮 万金油 及时雨 香饽饽 顶梁柱 主心骨 小算盘 冷门 热点 盲点 盲区 误区 雷区
  禁区 死胡同 绊脚石 垫脚石 里程碑 分水岭 转折点 导火线 导火索 催化剂 定心丸 眼中钉 肉中刺 花架子 半边天 门外汉 圈内人 过来人 当事人 目击者 见证人 继承人 候选人 发言人 代言人 经纪人 中介 中间人
  债主 房贷 抵押 利息 利率 股东 泡沫经济 通货紧缩 经济危机 金融危机 供过于求 市场经济 计划经济 宏观调控 可持续发展 环境污染 温室效应 全球变暖 臭氧层 生态系统 濒临 绝种 进化论 转基因 遗传学 干细胞
  神经系统 抗生素 病原体 潜伏期 后遗症 并发症 综合症 老年痴呆症 抑郁症 自闭症 焦虑 焦虑症 强迫症 心理学 心理学家 潜意识 潜能 潜规则 智商 情商 悟性 天分 天真 奠基 蔓延 弥漫 补偿 赔本 赔礼 赔罪
  赎罪 忏悔 自我批评 检举 揭穿 曝光 爆料 绯闻 造谣 辟谣 诽谤 诬陷 陷害 圈套 上钩 中计 识破 看穿 看破 看透 看好 看淡 看涨 侧重 偏见 偏心 偏执 偏袒 脱节 脱轨 脱胎换骨 脱贫 扶贫 贫困 贫民窟
  贫富差距 两极分化 草根 精英 公民权 霸权 霸道 蛮横 独裁者 民主党 共和国 安理会 领事馆 外交部 外交政策 谴责 罢工 罢课 背叛 告密 间谍 特工 特务 走私 贩毒 毒贩 戒烟 戒酒 戒备 警惕 警觉 防备
  防线 对策 纲领 纲要 提纲 抽样 大数据 云计算 漏洞 补丁 黑名单 防毒面具 豆腐渣工程 形象大使 印象派 腐蚀 腐败 腐化 贪官 清官 清廉 公道 责任感 成就感 归属感 幽默感 罪恶感 安全感 自卑 自尊 自尊心
  自嘲 自律 自制力 自欺欺人 自相矛盾 自力更生 自始至终 自以为是 自暴自弃 自告奋勇 实事求是 事半功倍 事倍功半 一举两得 一石二鸟 两全其美 三心二意 一心一意 全心全意 半途而废 画蛇添足 井底之蛙 守株待兔
  狐假虎威 对牛弹琴 亡羊补牢 掩耳盗铃 刻舟求剑 杯弓蛇影 愚公移山 塞翁失马 叶公好龙 滥竽充数 拔苗助长 揠苗助长 买椟还珠 南辕北辙 惊弓之鸟 画龙点睛 朝三暮四 望梅止渴 纸上谈兵 破釜沉舟 四面楚歌 完璧归赵
  负荆请罪 指鹿为马 熟能生巧 入乡随俗 名不副实 名列前茅 与众不同 想方设法 不由自主 不厌其烦 不闻不问 不劳而获 不择手段 不相上下 不屑一顾 莫名其妙 理所当然 理直气壮 迫不及待 兴高采烈 兴致勃勃 垂头丧气
  愁眉苦脸 眉开眼笑 哭笑不得 目不转睛 东张西望 左顾右盼 手忙脚乱 手舞足蹈 七上八下 七嘴八舌 五颜六色 五花八门 四通八达 四面八方 三番五次 三三两两 一干二净 一清二楚 一帆风顺 一无所有 一无所知 一事无成
  一视同仁 一言为定 一言难尽 一毛不拔 一鸣惊人 一目了然 一塌糊涂 百发百中 百战百胜 千辛万苦 千变万化 千军万马 万无一失 万事如意 心想事成 心满意足 心甘情愿 心平气和 心灰意冷 小心翼翼 粗枝大叶 马马虎虎
  马到成功 虎头蛇尾 鸡犬不宁 狗急跳墙 狼吞虎咽 如鱼得水 如虎添翼 骑虎难下 打草惊蛇 雪中送炭 锦上添花 火上加油 火上浇油 水落石出 水到渠成 山清水秀 风和日丽 风调雨顺 风平浪静 风雨无阻 鸟语花香 秋高气爽
  冰天雪地 倾盆大雨 人山人海 车水马龙 络绎不绝 川流不息 大同小异 大名鼎鼎 大器晚成 大公无私 大材小用 大吃一惊 大海捞针 大显身手 小题大做 小题大作 胆小如鼠 胆大包天 恋恋不舍 依依不舍 念念不忘 津津有味
  津津乐道 滔滔不绝 源源不断 井井有条 有条有理 有说有笑 有始有终 有求必应 有备无患 有眼无珠 有口无心 无精打采 无可奈何 无缘无故 无所事事 无影无踪 无微不至 无穷无尽 无忧无虑 无话可说 无动于衷 出口成章
  出生入死 从容不迫 从头到尾 循序渐进 循规蹈矩 持之以恒 坚持不懈 坚定不移 艰苦奋斗 艰苦朴素 勤工俭学 勤俭节约 刻不容缓 争先恐后 争分夺秒 日积月累 日新月异 日复一日 年复一年 古色古香 古往今来 家喻户晓
  众所周知 举世闻名 赫赫有名 丰衣足食 安居乐业 国泰民安 天长地久 天涯海角 天翻地覆 天经地义 天方夜谭 天壤之别 青梅竹马 郎才女貌 门当户对 白头偕老 百年好合 同舟共济 齐心协力 团结一致 相辅相成 相提并论
  相依为命 将心比心 设身处地 乐于助人 见多识广 见钱眼开 一见如故 博学多才 多才多艺 能说会道 能歌善舞 油嘴滑舌 口是心非 言行一致 言外之意 开门见山 直截了当 拐弯抹角 简明扼要 长话短说 实话实说 胡说八道
  胡言乱语 痴心妄想 白日做梦 望子成龙 重男轻女 传宗接代 养儿防老 孝顺 孝敬 孝子 尊老爱幼 因材施教 学以致用 温故知新 百闻不如一见 好事多磨 好景不长 物美价廉 货真价实 斤斤计较 精打细算 省吃俭用 挥金如土
  铺张浪费 弱肉强食 适者生存 优胜劣汰 物以类聚 旁观者清 祸不单行 雪上加霜 因祸得福 转危为安 化险为夷 死里逃生 九死一生 后顾之忧 后来居上 后悔莫及 前所未有 史无前例 独一无二 举世无双 数一数二 至关重要
  举足轻重 迫在眉睫 燃眉之急 当务之急 观影 诸位 以免 以便 难免 未免 不免 不妨 不禁 犹豫不决 狼狈 狡猾 个人主义 民族主义 理想主义 资本主义 社会主义 书生 八字 针灸 二胡 俗语 寓言 含义 主观 哲学家
  价值观 世界观 商标 绑架 无需 务必 祈祷 讨好 愤恨 负荷 联通 乐透 费率 门生 设或 虚惊 串行 问罪 串谋 弓形 恶斗 羞辱 铲平 交接 劝服 撬动 淡化 打转 仗势 组队 意译 砂岩 陡坡 高频 精锐 呵欠
  鼓吹 德性 精良 气绝 骨瓷 畅达 平信 纵容 群芳 涵意 查帐 椰油 激荡 传诵 窘迫 松缓 错时 连番 听凭 价差 碑文 经度 抄家 费神 严辞 肃然 哪知 主谋 理顺 超出 亏得 清谈 改悔 寒带 断气 邪门 凤梨
  高贵 地线 速效 冗杂 筹谋 英气 联队 民变 为伍 牙关 偏安 草案 集运 财赋 航司 末造* 国运 从速 荒疏 知交 万般 废人 球感 故知 作陪 腻味 应分 对家 血癌 瓦工 投军 正楷 有碍 博主 耻笑 温煦
  免掉 田役* 区码 病员 谋职 倾销 伐木 躲难 论题 应和 遗孤 编译 纪要 众说 刑拘 爆冷 报晓 摆烂 绘本 婉辞 复姓 刑堂 挺举 解禁 举证 死定 密钥 隐意 招致 结帐 伪证 抱负 贷方 谷地 织品 附体
  乳沟* 节育 撕票 复核 出炉 卡顿 风雅 谐趣 倒嗓 职守 史观 挂靠 转存 暗哨 半拉 水袖 润泽 欢容 遥望 险固 循分* 疯魔 装运 怒斥 陪护 变局 物力 尊荣 凡事 因公 估量 匆促 译著 看管 倒数 挥霍
  相依 武功 信服 轮转 气泵 丢丑 路人皆知 音符 红运 眷恋 干透 网赚 女权 裁切 暗亏 剧透 磁石 纷繁 要诀 计量 指印 双核 掌厨 供述 伤残 居功 蒙恩 即为 烛火 久已 史籍 套种 扼制 神志不清 搬用
  搅局 数列 庸医 准保 冰镇 安居 饲料 领教 勾勒 义子 命定 弦乐 道地 戒心 相中 视野 兑现 议定 悬空 逸致 敬词 控件 释然 重提 撼动 古语 提要 链条 达观 祖鸟 圆润 清朗 妥贴 过细 邀功 激愤 涉外
  财权 套裙 圆通 叙谈 索价 旧病 脑补 助产 定夺 失态 致词 法眼 积怨 毒化 帮办 书会 试问 并处 魄力 灭顶 呈献 政改 偏航 防堵 烦劳 抖动 两全 吹拂 硬性 速递 劫机 疏理 感奋 近人 防损 奋战 老本
  秀美 特效 催逼 煞住 升迁 蓄意 泪奔 锐利 产期 劝阻 求知 浅见 传扬 礼炮 托词 咬定 话亭 盛筵 盛誉 祈望 谱子 牵就 故都 驱使 光辉 设想 冲剂 筹划 旧习 牵连 伸直 凡俗 眷念 牟取 择日 黏贴 离弃
  按脉 抗原 豁然 顺境 结社 在下 行销 支使 验资 埋设 照管 绝佳 折服 上肢 存入 宴饮 原定 新锐 施恩 倾泻 进阶 铜管 铸铁 轻捷 硬仗 排毒 人杰 捐弃 瞎忙 质数 文饰 治标 军民 宛然 搏击 摇摆不定
  公办 野性 滑块 嫡系 研定 较量 淡然 采行 卖座 失宠 默哀 窝藏 复查 边幅 精妙 动因 松弛 提请 兼备 经久 留任 实弹 验明 超纲 铭牌 掩藏 追询 凭照 浊世 租用 高深 剪断 风潮 铜矿 明火 甄别 恍如
  折回 遗属 案底 积淀 门径 标的 招录 恶口 不俗 嘶吼 暗合 迟误 立志 调准 冲床 门徒 乳癌 现金流 污浊 自言 批注 折中 精炼 母系 采油 分拣 接生 传抄 绝情 玩弄 游移 誓词 大计 包涵 招惹 逆水
  信手 翻涌 排面 丧志 王座 请愿 冶炼 期满 附议 唇舌 边沿 背离 胜似 胆战 呆傻 农产 血汗 脊背 乘积 脱胎 顿足 贯彻 明丽 远赴 薄脆 冠冕 沃土 目眩 相持 查考 拐骗 谨守 瞒报 幼时 牧区 便中*
  花户* 岔口 抹杀 奈何 国宴 蠢汉 隐映 剖解 掩耳 接洽 隐没 勘验 实诚 热卖 要端 截距 洗雪 自研 好感 捉急 从动* 相面 逢迎 散尽 义行 声押 认领 语源 染毒 绑票 吉它 和煦 配制 舒坦 深思 自述
  宿愿 无常 意象 画风 指认 充填 甘于 新近 班房 甄选 顽症 搭载 警衔 妥帖 情味 清丽 勉力 点染 怪才 扮相 双标 礼崩乐坏 疗愈 备办 机缘 枉死 构件 社戏 分房 无上 能效 折罪 撒网 贩运 品控 疏失
  鼠辈 核势* 参数 会心 伟绩 违建 货品 卖乖 国威 将才 存续 全域 因循 挂名 陪都 竞逐 技痒 约请 敞口 单挑 汇演 本经* 偏废 交托 卧式 元勋 恰如 签售 币制 过誉 洪流 尾流 顾及 古稀 落空 洽商
  行刑 寿险 拼字 伏法 消受 余音 怪僻 明证 投产 封网 笃志 改水* 私了 重托 亲疏 置评 徐步 实操 冤屈 恶损 盛会 恶霸 报端 开外 险胜 不负 付诸 仿如 候场 出迎 刀工 汇票 参半 在逃 多寡 家室
  年关 往复 心田 成书 捕手 探看 接地 收条 收盘 败走 方才 暗河 历法 末路 板书 气度 河床 渗水 烧录 田鸡 生财 票证 福分 空港 索性 索要 丝雨 线报 罢休 羔羊 羹汤 习得 听候 臂膀 旧俗 旧历 旧貌
  万世 落得 着力 着眼 见报 角楼 谱架 变卖 走低 足见 跳台 践行 远期 野味 门道 开具 开合 难保 青花 面露 头球 马脚 高人 发丝 黑箱 易手 死信* 蛇头* 黑道* 黑钱* 大虫* 上半叶 不成文 吃不开
  吃得开 心头肉 长期性 立定跳远 哪门子 汤婆子*
  `,
  // 7
  `
  脱颖而出 丽词 丽语 丽日 学海 当空 比照 违别* 旧雨 知悉 知晓 甚或 申理 登时 目语* 祝谢 素日 结欢 结末 纵目 继室 置身 肩起 触目 踏歌 输理 释手 重九 重午 镇日 门冬 阳宗 风闻 善能 先鞭
  候乘 内兄 内内 分说 合子 告语 复返 壁立 就道 引别 惊鸿 成文 承望 拜会 提笔 散工 日刊 旧识 更夫 月轮 正室 毫无二致 求索 海内 消夜 率先 甲等 白种 盘道 盛饭 目成 秀发 秀丽 红轮 纵身 终天
  美善 美誉 般配 良缘 言传 讨还 设法 质地 跌市 还口 配给 酸曲 酸败 闲暇 陪葬 风姿 高阁 齐声 斟酌 供不应求 不言而喻 作别 傍近 承运人 不日 不时 不消 事关 要员 审读 受业 开河 封城 置办 罢手
  兴办 守候 诸如 以期 以防万一 予以 得以 加以 足以 难以 不愧 不屑 不慎 不容 不堪 不懈 不渝 不逊 不菲 不羁 不谋而合 不翼而飞 不胫而走 不寒而栗 不欢而散 不了了之 不伦不类 不卑不亢 不慌不忙
  不攻自破 不速之客 不遗余力 不可理喻 不可或缺 不堪一击 不堪设想 不省人事 不务正业 不分青红皂白 不管三七二十一 踌躇 优柔寡断 当机立断 斩钉截铁 雷厉风行 大刀阔斧 徘徊 徜徉 彷徨 迷茫 惆怅 惘然 忐忑
  惴惴不安 坐立不安 提心吊胆 胆战心惊 心惊肉跳 毛骨悚然 惊慌失措 惊心动魄 惊天动地 惊涛骇浪 惊世骇俗 目不暇接 眼花缭乱 琳琅满目 应有尽有 应接不暇 层出不穷 源远流长 博大精深 根深蒂固 潜移默化 耳濡目染
  耳熟能详 耳目一新 焕然一新 推陈出新 标新立异 独树一帜 独具匠心 别具一格 别出心裁 匠心 工匠 精益求精 惟妙惟肖 淋漓尽致 恰到好处 恰如其分 炉火纯青 登峰造极 出类拔萃 鹤立鸡群 名落孙山 江郎才尽 黔驴技穷
  束手无策 走投无路 山穷水尽 柳暗花明 绝处逢生 东山再起 卷土重来 死灰复燃 重蹈覆辙 前车之鉴 前功尽弃 功亏一篑 有志者事竟成 水滴石穿 滴水穿石 锲而不舍 孜孜不倦 聚精会神 全神贯注 专心致志 心不在焉
  漫不经心 掉以轻心 粗制滥造 敷衍 敷衍了事 应付自如 游刃有余 轻而易举 易如反掌 不费吹灰之力 迎刃而解 势如破竹 势不可挡 旗鼓相当 棋逢对手 半斤八两 不分上下 一决雌雄 一败涂地 一蹶不振 一筹莫展 一意孤行
  一厢情愿 一网打尽 一针见血 一丝不苟 一丝不挂 一贫如洗 一波三折 一拍即合 一触即发 一发不可收拾 刚愎自用 固执己见 目中无人 趾高气扬 得意洋洋 得意忘形 沾沾自喜 妄自菲薄 夜郎自大 虚张声势 虚情假意
  装模作样 装腔作势 装聋作哑 故弄玄虚 弄虚作假 弄巧成拙 适得其反 欲速则不达 急于求成 急功近利 杀鸡取卵 竭泽而渔 饮鸩止渴 因小失大 得不偿失 捡了芝麻丢了西瓜 顾此失彼 本末倒置 舍本逐末 避重就轻 欲盖弥彰
  此地无银三百两 含沙射影 指桑骂槐 旁敲侧击 冷嘲热讽 幸灾乐祸 落井下石 浑水摸鱼 顺手牵羊 见利忘义 忘恩负义 恩将仇报 过河拆桥 以牙还牙 以身作则 以身试法 以貌取人 以毒攻毒 以防 狼狈为奸 狼狈不堪 同流合污
  助纣为虐 罪魁祸首 罪有应得 恶有恶报 善有善报 咎由自取 自食其果 自取灭亡 自投罗网 作茧自缚 引火烧身 引狼入室 养虎为患 后患无穷 防患未然 未雨绸缪 居安思危 安于现状 随遇而安 知足常乐 随波逐流 人云亦云
  见风使舵 八面玲珑 世故 狡诈 狡辩 诡计 诡计多端 诡异 蹊跷 端倪 破绽 漏洞百出 言简意赅 语重心长 苦口婆心 言传身教 潜心 潜逃 潜质 内卷 躺平 社恐 直播带货 打脸 断舍离 小确幸 负能量 接地气 高大上
  高富帅 白富美 女汉子 剩女 凤凰男* 拜金主义 拜金女* 享乐主义 集体主义 种族主义 种族歧视 性别歧视 人道主义 现实主义 浪漫主义 完美主义者 机会主义 共产主义 帝国主义 殖民主义 殖民地 封建 封建社会
  奴隶制 科举 科举制 秀才 侠客 武侠小说 江湖 江湖骗子 四合院 牌坊 祠堂 族谱 家谱 风水先生 黄历 皇历 生辰八字 阴阳 五行 气功 拔罐 刮痧 穴位 经络 把脉 偏方 药膳 昆曲 皮影戏 评书 快板 琵琶 古筝
  唢呐 笛子 篆刻 印泥 宣纸 砚台 水墨画 景泰蓝 青花瓷 汉服 文言文 白话文 唐诗 诗经 论语 对偶 比拟 排比 修辞 反问句 双关 双关语 歇后语 谐音 典故 寓意 内涵 外延 实质性 属性 共性 惯性 韧性
  可行性 可塑性 客观性 相对论 辩证法 唯物主义 唯心主义 逻辑学 伦理学 美学 审美观 国内生产总值 知识产权 盗版 侵权 维权 仲裁 诉讼 被告 陪审团 开庭 判刑 缓刑 无期徒刑 有期徒刑 保释 通缉 通缉犯
  嫌疑人 嫌犯 供词 招供 证词 物证 赡养 抚养权 监护人 继承权 遗孀 寡妇 切磋 颓废 惋惜 压抑 朝气蓬勃 生机勃勃 彬彬有礼 若无其事 深思熟虑 忍无可忍 任劳任怨 举一反三 一知半解 走马观花 浮躁 肤浅
  光阴似箭 优待 无耻 无济于事 无中生有 垄断 剥削 敲诈 勒索 胁迫 逼迫 蔑视 鄙视 讥笑 挖苦 调侃 荒唐 离谱 离奇 务实 殷勤 恳求 哀求 央求 祈求 敬畏 仰慕 倾诉 巴结 迎合 气喘吁吁 汗流浃背 随机应变
  豁然开朗 恍然大悟 忌讳 鸦雀无声 杞人忧天 袖手旁观 视而不见 形影不离 分道扬镳 参差不齐 百折不挠 坚韧不拔 喧哗 一诺千金 一脉相承 一鼓作气 尚且 姑且 痛哭流涕 缝缀 板滞 促狭 浑圆 神功 陈化 惯有 漠视
  辩方 拓本 惊悸 释出 附耳 公投 冷厉 边陲 饵子 疏落 筹措 岸然 寄迹 重编 不无 暂短 投射 安养 流居 忽闻 清逸 倾盆 抵罪 硬派 慎密 令爱 孤寒 弩兵 纵论 遮断 环衬 语意 隐隐 休怪 佩饰 卵形 旧恶
  捕拿 融汇 撩人 离乱 骚然 绕膝 定睛 宣泄 暗器 联运 雅淡 偏颇 公称 荒漠化 遗风 迫令 蕴聚 无从 支系 同质 志怪 体悟 和洽 火急 舰只 剪径 二重 点见 滑坡 冷僻 财帛 奇崛 秘技 冲印 创见 浅露
  独步 成规 援用 辑录 自启 烦冗 转圈 绽破 破颜 恬波 转授 媒质 横斜 攻伐 心窄 盘弄 淑静 宿酒 永矢 眷怀 刻本 济济 危惧 绵连 叩谒 传译 摇撼 贪占 欣幸 照壁 莫逆 缠络 醇美 钦敬 改业 促求 泄出
  审酌 荒僻 吞声 狎昵 仇怨 寄怀 悲泣 作辍* 违失 判罪 释嫌 粮农 愚拙 艳冶 抱臂 凝望 神异 排解 特起 推计 欢实 健旺 微末 新异 略释 刚健 颖异 阻抑 谕示 若然 危途 厚赐 启齿 掬饮 重连 坎子
  微尘 答礼 就木* 烟霭 泄流 滨江 补缀 参杂 欲绝 苦趣 杜门 慈霭 裁答 复现 稳静 勇决 筛除 抗礼 滋蔓 交恶 琐闻 搏战 锐志 僵卧 宽余 借端 先哲 折抵 揪出 统购 蹬腿 危迫 翻作 浑号 喧呼 虚誉
  誊写 薄待 田土 长逝 边塞 广漠 偏注 展玩 倾耳 润笔 尊意 役畜 俸银 漏失 慈和 调匀 貌相 愚弱 冗食 天趣 漂洋 温存 殷红 便溺 馈送 丧仪 革退 田舍* 业经 隽誉 阴功 基肥 韵语 玄虚 辍笔 迂远
  采风 修睦 迷瞪 擦掠 恬适 狡赖 欠安 准星 发妻 善本 寒门 就里 济事 赤子 立身 着笔 里手 行客 铁石 末叶* 估衣* 愿心* 开言 面叙 方家
  `,
  // 8
  `
  不约而同 不可磨灭 斡旋 调停 桎梏 枷锁 羁绊 踌躇不前 踌躇满志 踟蹰 蹉跎 磋商 推敲 推诿 推搪 搪塞 塞责 渎职 玩忽职守 徇私舞弊 营私舞弊 舞弊 贪赃枉法 贪得无厌 欲壑难填 骄奢淫逸 穷奢极欲 纸醉金迷
  醉生梦死 奢靡 靡靡之音 萎靡 萎靡不振 颓丧 懊悔 悔恨 悔不当初 追悔莫及 扼腕 扼杀 遏制 遏止 抑扬顿挫 郁郁寡欢 闷闷不乐 忧心忡忡 焦头烂额 心急如焚 心力交瘁 心驰神往 心旷神怡 心悦诚服 心照不宣
  心有余悸 心猿意马 心血来潮 心血 呕心沥血 殚精竭虑 处心积虑 煞费苦心 煞有介事 别有用心 居心叵测 心怀叵测 蠢蠢欲动 跃跃欲试 摩拳擦掌 磨刀霍霍 枕戈待旦 剑拔弩张 针锋相对 口若悬河 巧舌如簧 侃侃而谈
  信口开河 信口雌黄 言过其实 夸大其词 危言耸听 耸人听闻 骇人听闻 闻所未闻 匪夷所思 扑朔迷离 错综复杂 盘根错节 千丝万缕 千钧一发 岌岌可危 朝不保夕 朝夕相处 欣欣向荣 蒸蒸日上 蓬荜生辉 蔚然成风 蔚为大观
  叹为观止 美不胜收 赏心悦目 沁人心脾 沉鱼落雁 闭月羞花 倾国倾城 国色天香 亭亭玉立 婀娜 妩媚 妖娆 窈窕 风华正茂 风流倜傥 温文尔雅 文质彬彬 道貌岸然 衣冠楚楚 衣冠禽兽 人面兽心 笑里藏刀 口蜜腹剑
  阳奉阴违 两面三刀 尔虞我诈 勾心斗角 明争暗斗 明哲保身 同床异梦 貌合神离 若即若离 若有所思 若隐若现 泰然自若 谈笑风生 谈笑自若 安之若素 从长计议 高瞻远瞩 深谋远虑 运筹帷幄 胸有成竹 成竹在胸 稳操胜券
  所向披靡 披荆斩棘 乘风破浪 勇往直前 一往无前 前仆后继 前赴后继 视死如归 赴汤蹈火 义无反顾 义不容辞 义愤填膺 怒发冲冠 怒不可遏 忍辱负重 委曲求全 逆来顺受 鞠躬尽瘁 死而后已 死心塌地 赤胆忠心 忠心耿耿
  肝胆相照 推心置腹 开诚布公 赤诚 赤裸裸 真知灼见 提纲挈领 纲举目张 融会贯通 触类旁通 囫囵吞枣 不求甚解 走马看花 蜻蜓点水 浮光掠影 浮夸 浅薄 浅尝辄止 戛然而止 适可而止 望而却步 望而生畏 望尘莫及
  望洋兴叹 自愧不如 自叹不如 相形见绌 相得益彰 珠联璧合 天衣无缝 天作之合 天网恢恢 天马行空 天花乱坠 海市蜃楼 空中楼阁 昙花一现 稍纵即逝 转瞬即逝 白驹过隙 沧海桑田 沧海一粟 沧桑 饱经沧桑 饱经风霜
  风尘仆仆 风烛残年 风云人物 风云变幻 风起云涌 风声鹤唳 草木皆兵 草菅人命 惨绝人寰 惨不忍睹 触目惊心 触景生情 睹物思人 物是人非 今非昔比 时过境迁 与时俱进 因循守旧 墨守成规 故步自封 抱残守缺 冥顽不灵
  执迷不悟 迷途知返 悬崖勒马 浪子回头 改邪归正 弃暗投明 痛改前非 洗心革面 改过自新 既往不咎 网开一面 手下留情 厚此薄彼 厚颜无耻 恬不知耻 无稽之谈 无懈可击 无坚不摧 无所不为 无所适从 无地自容 无可厚非
  无可救药 无可非议 无的放矢 无病呻吟 莫衷一是 莫须有 众口难调 众志成城 众望所归 众叛亲离 孤注一掷 孤陋寡闻 曲高和寡 阳春白雪 雅俗共赏 脍炙人口 家徒四壁 入不敷出 债台高筑 囊中羞涩 囊括 席卷 遏抑 攫取
  压榨 榨取 盘剥 搜刮 敲诈勒索 要挟 蹂躏 糟蹋 践踏 藐视 鄙夷 轻蔑 嗤之以鼻 讥讽 奚落 揶揄 诙谐 荒诞 荒谬 诡辩 悖论 悖逆 谬论 谬误 荒诞不经 毋庸 毋宁 务虚 殷切 恳切 乞求 景仰 倾慕 倾注
  倾向性 趋之若鹜 趋炎附势 阿谀奉承 溜须拍马 谄媚 投其所好 投机取巧 投机倒把 投桃报李 礼尚往来 来日方长 来龙去脉 气势汹汹 气急败坏 汗牛充栋 汗马功劳 功不可没 功成名就 急中生智 见机行事 见缝插针
  见微知著 一叶知秋 一孔之见 管中窥豹 盲人摸象 以偏概全 牵强附会 牵强 照猫画虎 东施效颦 邯郸学步 鹦鹉学舌 拾人牙慧 咄咄逼人 声嘶力竭 歇斯底里 茅塞顿开 发人深省 入木三分 咬文嚼字 晦涩 隐晦 隐喻 避讳
  守口如瓶 缄默 寥寥无几 凤毛麟角 如履薄冰 如火如荼 相濡以沫 覆水难收 尘埃落定 因噎废食 声东击西 置之不理 熟视无睹 视若无睹 如出一辙 殊途同归 背道而驰 大相径庭 迥然不同 洞察力 百无聊赖 不胜枚举
  不知所云 不足为奇 差强人意 首当其冲 殆尽 泯灭 沉湎 沉溺 沉沦 沦为 衰落 衰败 衰竭 流离失所 颠覆 溃败 踉跄 蹒跚 举步维艰 坦荡 缠绵 肆意 肆无忌惮 肆虐 猖狂 嚣张 喧嚣 喧宾夺主 鸿沟 一气呵成
  一蹴而就 效仿 骤然 哽咽 呜咽 一举一动
  `,
  // 9
  `
  觊觎 睥睨 龃龉 饕餮 狡黠 倥偬 筚路蓝缕 栉风沐雨 胼手胝足 宵衣旰食 焚膏继晷 凿壁偷光 悬梁刺股 韦编三绝 鳞次栉比 星罗棋布 合纵连横 折冲樽俎 越俎代庖 尸位素餐 沐猴而冠 沆瀣一气 鸡鸣狗盗 罄竹难书
  擢发难数 恶贯满盈 十恶不赦 怙恶不悛 暴殄天物 飞扬跋扈 颐指气使 盛气凌人 振聋发聩 醍醐灌顶 鞭辟入里 龙飞凤舞 妙笔生花 字斟句酌 借喻 转喻 讳莫如深 讳疾忌医 缄口不言 三缄其口 噤若寒蝉 噤声 万马齐喑
  寂寥 寥若晨星 沧海遗珠 敝帚自珍 敝帚千金 如坐针毡 芒刺在背 如鲠在喉 骨鲠在喉 如数家珍 如法炮制 如丧考妣 如胶似漆 如日中天 如雷贯耳 如影随形 举案齐眉 琴瑟和鸣 琴瑟 伉俪 伉俪情深 破镜重圆 木已成舟
  盖棺论定 盖棺定论 图穷匕见 图穷匕首见 东窗事发 原形毕露 水中捞月 镜花水月 黄粱一梦 黄粱美梦 南柯一梦 庄周梦蝶 庸人自扰 杞人之忧 削足适履 郑人买履 抱薪救火 釜底抽薪 瞒天过海 金蝉脱壳 李代桃僵 隔岸观火
  坐山观虎斗 鹬蚌相争 螳臂当车 螳螂捕蝉 蚍蜉撼树 以卵击石 以逸待劳 唾手可得 探囊取物 瓮中之鳖 请君入瓮 置若罔闻 置之度外 充耳不闻 视如敝屣 鸡肋 味同嚼蜡 索然无味 阑珊 踽踽独行 茕茕孑立 形影相吊
  孑然一身 泾渭分明 良莠不齐 鱼龙混杂 鱼目混珠 真伪莫辨 真假难辨 明察秋毫 洞若观火 洞悉 洞见 窥视 窥探 略见一斑 挂一漏万 百炼成钢 坚忍不拔 不屈不挠 不落窠臼 不落俗套 不刊之论 不易之论 不绝如缕
  不绝于耳 余音绕梁 绕梁三日 不负众望 不孚众望 不一而足 不明就里 不置可否 不以为意 不足为训 不足挂齿 不耻下问 不共戴天 不偏不倚 万人空巷 空穴来风 明日黄花 始作俑者 罄尽 消弭 湮没 沦丧 衰微 凋零 凋敝
  民生凋敝 生灵涂炭 哀鸿遍野 颠沛流离 倾覆 覆灭 覆没 全军覆没 溃不成军 溃烂 糜烂 靡费 蹙眉 步履蹒跚 步履维艰 磕磕绊绊 跌跌撞撞 跌宕 荡气回肠 荡然无存 旖旎 缱绻 缠绵悱恻 恻隐 恻隐之心 恣意妄为 猖獗
  嚣张气焰 甚嚣尘上 尘嚣 反客为主 鹊巢鸠占 鹏程万里 鸿鹄 燕雀安知鸿鹄之志 洋洋洒洒 连篇累牍 只言片语 言犹在耳 言不由衷 言不及义 一言九鼎 一言以蔽之 一衣带水 一挥而就 困兽犹斗 垂死挣扎 苟延残喘 苟且
  苟且偷生 苟同 不敢苟同 尚可 姑息 姑息养奸 韬光养晦 纵虎归山 斩草除根 赶尽杀绝 杀一儆百 杀鸡儆猴 杀鸡吓猴 以儆效尤 上行下效 赝品 鼎力相助 问鼎 问鼎中原 逐鹿中原 鹿死谁手 群雄逐鹿 官逼民反 改朝换代
  禅让 篡位 僭越 贬谪 谪居 归隐 隐逸 蛰伏 蛰居 须臾 刹那 弹指之间 弹指一挥间 倏忽 倏然 蓦然 戛然 潸然泪下 泪如雨下 涕泗横流 嚎啕大哭 啜泣 抽噎 瞰临* 贫液* 出继* 权舆* 称钱* 正港* 套磁*
  潜踪* 渺远* 即令 后影* 征衫* 春困 踏看 题花* 秋灌* 再迁* 受俸* 帛金* 赐姓* 孤征* 天演* 宵征* 竹舆* 令誉 剥啄* 操坪* 纺丝* 火犁* 衰人* 属世* 柄国* 时菜* 换帖* 花押*
  合叶* 剂子* 折钱* 交契* 微漠* 池盐* 步韵* 屠毒* 清酌* 襟度* 宿恨* 戍角* 驭气* 暖轿* 医卜* 逃禄* 连坐 连合* 示寂* 吃布* 皇古* 逾垣* 倒灶* 兔径* 府幕* 登仙* 逃席* 枕块*
  润资* 由径* 谢孝* 毕典* 许嫁* 乔林* 御弟* 逆臣* 笃病* 相恶* 延会* 应市* 皇天后土* 戚谊* 越礼* 岁出* 耳软* 嘴松* 夹馅* 熟荒* 饼肥* 尘云* 天量* 泥腿* 着棋* 罪孽 膀爷*
  官翻* 讨吃* 卖卜* 仙去* 羊桃* 北叟失马* 辛丑* 辛未* 己丑* 己未* 旧学* 了局*
  `,
];

/** Correct, but dated, bookish, regional, odd or too narrow to train. Seen one by one without a level; never a beginner word. */
const NOT_TRAINED = new Set(`
  上钟 下片 世伯 中装 二侧 五度 他性 他用 任听 作下 信笔 倒换 假手 偏房 做球 传习 兜头 内弟 光笔 冰船 冰轮 刨子 别脸 刷夜 劈头 动问 包袋 北鼻 午马 印次 原水 去得 叔母 句数 可心 合心 名儿
  呼机 品月 品绿 员警 喜车 嗅盐 嘴子 喷桶 嚼子 四近 四体 回口 回空 国棋 围场 地台 地脚 作合 基脚 墨笔 壁助 壁报 多个 多星 大生 大只 天儿 太公 太爷 女卫 奶名 奶子 好道 如云 姐丈 姑子 姨丈
  娘妈 婆子 季子 子母 子民 家蝇 察察 封三 封二 封里 寻出 寻的 对心 对火 少东 就口 尾子 局子 尸块 屏门 屯子 师丈 师尊 帮同 幼马 几希 几案 弟妇 弱听 张目 后心 后生 得很 得要 怎生 恶水 我等
  房室 找见 把妹 把拔 折头 排客 采果 搞钱 搭坐 搭白 收冬 收线 放鸟 数出 日来 日中 早岁 星名 暖化 书案 书眉 书立 会子 月分 月缺 月蓝 有次 朝雨 望日 业大 业师 椅凳 椰菜 横眼 横直 检定 歇气
  正着 母机 比来 比特 毛猪 水绿 河叉 泡子 波面 泵灯 凑手 汤婆 汤盘 准头 灰水 炸锅 照得 烧包 烧心 热裤 灯头 爸比 片时 牛只 牡牛 玉音 班台 现下 球台 生息 生铁 生养 男家 留话 留难 发刊 发春
  发气 百出 百十 百脚 皮子 益加 盘碗 盘餐 眼目 碧眼 祝好 秽水 谷草 空性 空日 空头 端站 童子 童床 笑气 笔头 答白 节候 简帖 笼鸟 粉车 纽子 纸书 终了 结了 结子 丝网 翻本 老姥 老谱 耍子 胡瓜
  膀子 膀臂 脑花 自要 自高 舟船 船帮 色光 色子 色钟 花床 菌伞 庄客 茶砖 着花 葱黄 蛋蛋 蛋包 血雨 衣子 衣履 被毛 要子 要得 见亮 见方 见天 角门 词眼 词族 试表 语画 识得 猫门 卖笑 走山 走马
  起种 跌风 跑表 跟包 路条 跳井 跳价 跳蛋 车带 车马 轮候 辣鸡 辞书 迎头 近零 远人 迟慢 钉头 针鼻 银条 银红 钱树 钟乐 钟面 铁打 长男 门客 门扇 开交 开先 开映 关张 阿谁 雀鸟 难行 雨人 云头
  零的 震蛋 面种 顶板 顶面 头一 头里 头头 颈子 风场 飞鼠 飞腿 脏脏 马表 马头 发脚 鱼粉 鱼花 鱼子 麦酒 点交 龙豆 鼻儿 老黑 百般 怯生 七和弦 三音度 五音度 上弦月 不大离 不离儿 不去理 主日学
  二次方 二等车 二轮片 二过一 人头熟 冰河期 卵用鸡 叔丈人 右前卫 左前卫 命名日 当当车 四角裤 地面层 坏分子 多侧面 多早晚 多水分 大伯子 大冰期 大小眼 天那水 天门冬 太阳蛋 女儿红 女公子 字帖儿
  害月子 害肚子 封河期 少东家 尸体袋 带上门 平地机 弯管面 彩电视 快熟面 手拉车 打印头 打来回 把马子 折过儿 招风耳 挨时间 收盘价 最高等 有了胎 机加酒 柠檬鸡 梳妆室 洗涤机 淑女车 乌饭果 烟管面
  煎炸油 热香饼 熊皮帽 狗咬狗 现金牛 甘蓝菜 番木瓜 短打扮 蒙松雨 石南花 硬壳果 硬磁盘 稍早时 空心面 第四台 简帖儿 绿帽子 绿花菜 绿菜花 米粉肉 细颈瓶 老鼻子 老来少 耳根子 脸巴子 花池子 茶缸子
  着道儿 红不让 绵白糖 里外里 表蒙子 门到门 阳世间 鸡子儿 鸭子儿 香胰子 高球杯 鬼才信 鱼肚白 鸟眼纹 黑瞎子 熊瞎子 龙骨车 黄热病 小家鼠 小年人 小胖爪 少块肉 八八六 十一路 公主车 一门式 一中一台
  两个中国 半表半里 二八佳人 低等动物 六方会谈 跳一只脚 空头市场 结球甘蓝 罐头起子 相同名字 手头现金 多看几眼 汽车戏院 有钱有闲 不加牛奶 要加牛奶 星相十足 猪狗不如 卫生用纸 部分工时 晚半天儿 这早晚儿
  半开半关 中间路线 四眼田鸡 十三张 软饭男 个中人 发现物 单脚跳 单色画 又来了 太阳灯 太阳窗 家族树 小寿星 小毛头 小眼角 就晚了 它本身 定时钟 分头路 打假球 投影机 复映片 收报室 新出生 旅游客 时装鞋
  果子露 查字法 正当时 船运业 色拉酱 宝特瓶 印钞票 冷却塔 做市商 单放机 单班课 餐桌盐 高热病 驾帆船 试水温 结对子 笔杆子 一壁 一夕 一秘 一血 丁未 七声 三厢 三春 三牲 上刑 上覆 上农 上分 下奶
  下崽 下情 下聘 下视 不二 不儿 不图 不才 不惟 不恤 不忿 不怠 不材 不若 不谓 且休 世涛 世职 丙午 丙型 丢官 并口 并坐 中师 中厅 中径 中盘 中饱 中魔 串岗 串戏 串换 丹彩 丹方 主厅 主环 主嫌
  乖离 乘组 乘隙 乘龙 乙丑 九渊 乞人 乞食 乳部 乳燕 乾旦 干嚎 干号 乱党 了债 事势 事体 二伏 二指 互扔 五五 井绳 交睫 交驰 交帐 交兵 京兆 亭长 人丛 人寰 人瑞 人盾 人蛇 什器 什菜 仁惠 仁术
  仇隙 仔畜 仔肩 仔姜 仗腰 仙岛 仙乡 代罪 令弟 令正 令节 任事 任所 仿皮 仿行 伏惟 伏汛 伏流 伏虎 何所 余月 余车 佣钱 侍弄 侮慢 侵彻 侵晨 促织 促声 俏货 俗家 俗辣 保藏 信从 信意 俯伏 俸给
  俸钱 俩钱 倍儿 倒休 倒仓 倒坍 倒写 倒帐 倒槽 倒相 倒蛋 倒把 候虫 借契 值星 伟器 伟举 伟观 伟丽 偏厦 偏将 偏殿 偏西 停俸 健诊 偶一 偶合 偶犯 偷汉 伪顶 伪经 傍午 傍边 备悉 佣妇 佣工 传写
  传参 传见 传观 倾危 倾动 倾羡 倾盖 倾颓 仪卫 俭学 俭腹 俭薄 优角 优游 储币 允宜 元青 元龙 凶死 光爆 光耦 克俭 克期 兜捕 兜翻 内中 全豹 两仪 两造 公勺 公了 公亩 公股 六陈 共话 兵乱 兵制
  其所 典质 兼蓄 兼课 冗兵 冗务 冗官 冗数 冠子 冬烘 冰坝 冰蛋 凌夷 凌杂 凝肩 凡庸 凡近 凡百 凯子 凶丧 凶年 凶党 凹线 出亡 出伏 出官 出尖 出恭 出罪 出脱 函大 函购 函送 刀笔 刃具 分相 切嘱
  切末 切音 切盼 刑网 刑辱 刑房 初叶 别庄 别筵 刨程 利市 刺儿 刺棱 前儿 前冠 前翅 剖白 剖辩 刚架 刚体 割弃 剧荒 劈手 劈脸 力钱 功烈 加哩 加委 加意 加俸 劫夺 劫寨 劫洗 劫营 劫道 劫余 劲卒
  劲拔 勃兴 勇略 勋绩 劳倦 募缘 势族 势要 勤密 勤朴 勤王 勤苦 劝农 匀净 勾留 包巾 包活 包粟 包荒 包皮 包剿 化日 汇映 匹偶 区画 十干 博斗 博识 卜问 卜宅 卜居 卜征 卜甲 卜课 卜骨 卡弹 印玺
  印盒 危径 危笃 危困 即如 即早 即由 卷巴 却倒 却病 厄境 原拟 原爆 厌薄 去国 去岁 参谒 参酌 反剪 反坐 反诗 受格 受窘 受穷 丛谈 叔祖 口锋 叨扰 叩见 叫驴 可儿 可堪 台端 台磅 史传 右舷 右袒
  叶韵 司导 司祭 司药 吃油 合式 合股 合议 合音 合页 吉士 名位 名刺 名籍 名源 名宿 吐艳 向火 向盘 吧务 吧托 含气 吭气 吸地 吸把 吸留 吹台 吹胀 呆帐 告便 告求 周狗 呵喝 呼召 呼喝 呼弄 咯嚓
  咯血 咱家 哀劝 哀子 哀戚 品服 品节 哇靠 哈尼 哈扣 哈棒 哭灵 唐花 唱商 唱臂 商兑 商酌 善策 喉韵 喜筵 喝挂 喝茫 丧乱 丧亡 丧棒 丧荒 丧身 叹惜 叹赏 嘉会 嘴敞 嘴牢 囊揣 四围 四境 四旁 四灵
  回充 回嘴 回描 回回 国柄 土洋 土温 图存 图轴 在朝 地亩 地炉 地积 地笼 地邻 地速 坐探 坐蜡 坑井 坑木 坤包 垂垂 型板 堂房 坚执 坚明 报单 报德 涂家 涂径 塞尺 塞渊 填密 尘俗 境域 垫支 垫档
  坠子 坠胡 坠胎 堕楼 坟山 壁厢 坏种 坏鸟 士子 寿考 寿材 寿筵 外协 外积 多报 多束 多叶 多模 夜壶 夜惊 梦核 梦遗 大解 大韵 天渊 天篷 夫权 央中 央及 失单 失坠 失宜 失欢 失着 失迎 夷平 夷灭
  夷然 夹当 夹批 奇伟 奇士 奇祸 奇羡 奇览 奏帖 契子 套包 奠都 奢丽 奥援 奶帅 奶拽 奶母 奴化 奴工 如草 如一 妄人 妄取 妄断 妄为 妄言 妄语 妖人 妖邪 妆饰 妥实 妹婿 姆指 姥娘 威厉 威德 威烈
  威灵 威显 娱遣 婉妙 媒界 嫁资 嫌忌 嫌怨 嫌猜 嫡传 嫡堂 嫡子 嬉耍 娇红 娇黄 子丑 子代 子层 子目 子粒 子规 孔殷 季世 季候 季父 季相 季诺 孤山 孤拐 孤绝 孤证 孤陋 宅舍 守兵 守制 守御 守拙
  守更 守服 安可 安枕 安舒 宏儒 宏愿 宗地 官俸 官倒 官客 官家 官称 官舱 官费 官盐 定作 定洋 定弦 定银 客堂 宣认 宣明 宫位 宫掖 宰人 宰制 害命 害眼 害马 宴乐 宵小 家佣 家兄 家叔 家严 家姐
  家姑 家嫂 家慈 家弟 家轿 容受 容或 容让 宿世 宿仇 宿债 宿儒 宿分 宿夜 宿弊 宿昔 宿处 宿诺 寂寂 寂灭 寄名 寄女 寄子 寄父 寄母 寄辞 寄顿 寄递 密帐 密排 密接 密致 密植 寒碜 寒衣 察纳 察验
  寡人 寡助 寡情 寡陋 寥落 实利 实参 实岁 实洋 实根 审干 审度 审处 写本 宽假 宽免 宽弘 宽洪 宽减 宽缓 宽解 宽贷 宽赦 宽饶 封四 封冻 封刀 封裹 封疆 将伯 将官 专征 专司 尊公 尊命 尊堂 尊尚
  尊从 尊翁 尊亲 尊驾 寻摸 对亲 对衬 对局 对过 小受 小攻 小建 小婿 小尽 小粉 小韵 小妖 少刻 少艾 少间 就伴 尾击 尾欠 尾矿 尾班 尿点 局麻 屁屁 屁精 屁轻 居人 居位 居奇 居官 居第 居间 屈体
  屎意 屏条 展布 展缓 展陈 屉子 层子 属意 属文 属音 屯落 山子 山泽 山洼 山斗 岩径 岸标 峰线 崖谷 崖限 岗卡 岗地 崛立 崩倒 崩决 崩陷 崭亮 崭劲 崭晴 崭然 崭齐 州伯 工校 工频 左券 左舷 左袒
  巧妇 巧诈 差派 差误 差谬 已灭 巴先 巴巴 市引 市曹 布囊 帖服 帛画 帝后 师奶 帐子 帐幔 帐幕 带调 常俸 常模 幔子 幡然 币别 干休 干证 平伏 平坟 平畴 平锅 年俸 年兄 年尊 幸进 干才 干校 幽径
  几微 几至 床侧 床铃 序次 底汁 底界 底阀 店钱 庭堂 庭除 康强 厕身 廉直 庙主 庙塔 厂主 厂史 厂工 厂矿 废然 废钢 广传 延搁 延见 建商 建基 建白 弓足 弓身 引得 引河 引见 引桥 弛缓 弦数 弱侧
  弱脉 强兵 强嘴 强如 强梁 弹压 弹斥 弹纠 弥天 弥封 弥月 弥望 弥满 弥缝 弯男 汇算 形胜 形神 形色 形质 彩扩 彩练 彩声 彩蚌 往例 往岁 往程 往迹 征尘 征夫 征帆 征敛 征衣 征马 征传 征士 征实
  征状 待复 律条 后娘 后文 后缘 后翅 后调 后附 径迹 径路 径道 得中 得令 得证 从俭 从兄 从子 从母 从父 从缓 从艺 御手 复信 复岗 复市 复旧 复萌 复转 复驶 微径 微臣 微贱 心土 心战 心毒 心疑
  心羡 心秀 心重 心瓣 忍耻 忘机 快嘴 快班 忽哨 忽布 忽忽 怒容 思谋 思议 思亲 怠忽 急派 急袭 急要 性地 怨命 怨叹 怨尤 怨敌 怨艾 怪秘 怪道 怪象 怯子 恒力 恢恢 恨事 恨人 恨恶 恩膏 恩义 恬和
  恬畅 恬美 恬退 恬雅 息票 恰合 恰遇 悦色 悟入 凄楚 情志 情事 情状 惑星 惕然 惠临 恶少 恶德 恶恨 恶岁 恶气 恶癖 恶舌 恶迹 恶辣 想望 想头 意谓 愚妄 愚意 愚氓 愚蒙 愚见 爱滋 爱爱 感佩 感愧
  感愤 感戴 感发 愣干 愣说 愧恨 愧汗 慈颜 态样 惨事 惨杀 惨毒 惨红 惨然 慢说 忧灼 忧闷 惫倦 惫懒 惫赖 凭依 凭信 凭倚 凭单 凭准 凭藉 愤富 愤激 懂局 应名 应敌 应诉 应诊 应点 懒怠 怀春 怀禄
  怀炉 悬荡 成丁 成圈 成夜 成教 成话 成象 成骨 我去 戒命 戒子 戒慎 戚友 戚属 戚族 截尾 戏偶 戳儿 戳咕 戳子 戳搭 戳记 户限 房舱 所部 所居 手交 手式 手排 手松 才德 扎款 扒犁 扒车 打兑 打哄
  打奶 打席 打尖 打枪 打炮 打瓜 打赖 打紧 打胎 打顿 打食 打酒 打鸟 扣去 扯直 扳价 扳本 扳道 扶掖 扶犁 批汇 批命 批覆 承做 承平 承应 承欢 承籍 承顺 承头 抄查 抄近 抄道 把屎 把立 抑塞 抓马
  抖搂 抗直 折兑 折杀 折秤 披垂 抱窝 抱睡 抵拒 抽搭 抽斗 抽插 拂士 拂逆 拆息 拉圾 拉夫 抛脸 抛费 拍发 拍电 拍点 拔染 拘囚 拘执 拘守 拘拿 拘检 拙朴 拙直 招请 拜认 拭除 拳棒 拼力 拼拢 拼版
  拽步 指授 指摹 指板 挈带 挈挈 挑花 挨延 挨擦 振频 挽具 挟怨 捉取 捏估 捐班 捐生 捐背 捧托 扫眉 掉向 排屋 排闷 排萧 掖垣 掖门 掠卖 推尊 推故 推甄 推衍 推许 掩杀 措大 措意 掬水 提掖 扬召
  扬谷 捣卖 搬唆 搬请 搬铺 搭咕 搭膊 搭盖 摸吧 摸象 撂地 撑拒 撒然 撒脚 撬窃 擅美 择刺 择食 击刺 挡琅 挡郎 操切 操神 操舟 操法 挤咕 擦子 掷色 摆子 攀害 拦检 拦柜 攘善 攘场 攘外 攘灾 攘羊
  攘袖 攒聚 攒集 支恐 支族 支根 攻灭 放刁 放告 故第 故迹 故业 败德 散亡 敬备 敬悉 敬烟 敷布 敷裹 数伏 敛迹 料持 斥退 断袖 方命 方城 旋臂 旬课 旬首 昂昂 昂藏 明里 春灌 晓喻 旷夫 旷职 旷费
  晕糊 暑瘟 暗滞 暗暗 智牙 曲射 曲尺 更卒 更番 更递 更鼓 书函 书肺 书角 会攻 会死 会漏 会首 月俸 月坑 月岩 月工 有劳 有顷 服硬 服老 服辩 木糠 木醇 末儿 末子 末席 末煤 末篇 末茶 末艺 末车
  杓子 杜口 杜宇 材积 束狭 东床 东归 板板 板烟 板鸭 板鼓 枉劳 枕藉 林薮 枝晶 架拐 枷销 柄臣 柘树 柘黄 查没 株治 核儿 格致 条陈 梯己 械系 弃樱 棍杖 棕缚 棕编 栈单 栈径 栈恋 栈房 栈租 栈车
  业龙 榜笞 荣归 荣美 荣军 枪替 桨手 槽车 乐句 乐歪 机要 机谋 机运 横死 横陈 欠抽 次贫 次韵 钦仰 钦犯 款伏 款宴 款服 款步 歇心 歌子 歌筵 欢势 欧尼 正意 步操 步武 步犁 岁俸 岁序 岁首 归省
  殊乡 杀软 杀进 壳儿 壳菜 殿卫 母丧 母弹 毒株 比湿 比冲 比附 气楼 气锤 水马 水玉 汞灯 汽暖 沃灌 沉凝 沉潭 沙司 沙瓦 油塔 油子 油鞋 油鸡 沿例 沿儿 泄泻 法儿 泥古 泥守 洋罪 洋苏 洋碱 洗绿
  洞鉴 津浪 津泽 泄怒 泄痢 洪渊 洪炉 洲府 活分 活板 活瓣 派势 派司 流冗 流刑 流辈 流韵 浩室 浪莽 浮上 浮利 浮图 浮薄 浮财 涉想 涉历 涵淡 淑世 淘析 淘神 淫径 淫乐 淫雨 深密 渊广 渊冲 渊泉
  渊渊 渊谋 渊识 渊谷 渊远 混作 混茫 淹博 淹灌 淹留 淹盖 浅学 浅鲜 清恬 清议 减俸 游赏 渺运 浑如 凑趣 溜边 灭度 涤去 涤虑 滑沙 滚奏 满孝 渔捞 渔获 漂绿 漂雷 漏壶 漏泄 漫应 漫改 浆洗 浆硬
  潭奥 潭底 潭府 溃兵 溃决 澄渊 济危 济急 泻肚 濒河 洒布 湾环 火儿 火刑 火湖 火眼 火腿 灰领 灼急 炫弄 炮铜 为毛 烈怒 乌涂 乌气 乌蓝 焙干 焙粉 无任 无局 无恒 无翅 无遗 炼句 烟屁 烟海 照直
  照骗 烦冤 熊包 熏风 热帖 热容 燃眉 烧埋 烧硬 烧胎 营垒 营盘 争臣 争衡 父丧 父级 爽健 爽捷 爽然 爽目 爽约 版筑 牙祭 牧畜 牧犬 特免 特调 犬种 犯劲 犯浑 犯戒 狂甩 狐女 狗带 狠绝 狼顾 猛丁
  猛可 猴儿 独独 独体 猎潜 兽行 玄孙 玄秘 玄色 玄远 玄青 率然 玉成 王化 玩咖 玩索 玻片 珠母 珠流 珠灰 珠玉 班秃 理儿 理则 理化 理路 瑞色 瑟索 环肌 瓦亮 甄审 甄拔 甄用 甄试 甄陶 甚且 甚巨
  甚微 产粮 用间 用项 田陌 甲午 甲第 申奏 申状 申说 申谢 申雪 畏友 留传 留别 留客 留班 留都 略略 番椒 番番 画押 画轴 异父 异说 异读 当轴 疏率 疏放 疑冰 疑忌 疑涉 疑狱 疲匮 疾首 病笃 病者
  痴想 痴长 登极 登轮 发给 白刃 白奴 白托 白文 白汤 白碑 白脱 白钢 白陶 白饶 百谷 皇皇 皮脸 益趋 盛妆 盘倒 盘曲 盘陀 盘头 盘香 目数 直捷 直僵 相保 相传 相劝 相帮 相投 相违 盼复 省垣 省治
  省流 省便 眉端 真怪 真牛 眩人 眩丽 眷区 眷爱 眷注 眼岔 眼时 眼柄 眼格 眼毒 眼波 眼证 督责 睦亲 矩尺 短多 短欠 短衣 石庭 石渠 研求 研考 砸毁 硬陆 硬扎 碧瓦 碧血 碰损 磕糖 磨子 示恩 示复
  社火 神位 神作 神慰 神隐 禄位 禄俸 禄命 禄籍 禄食 禄养 禁制 禁受 祸首 祷念 私偏 私掠 私办 私盐 秋征 秋汛 种块 积叠 积恶 积物 积祖 积贼 积渐 稳贴 稳厚 穴播 穴头 空匮 空怒 空疏 窗幔 窝主
  窝夫 窝工 窃权 立委 立绒 立蛋 立轴 章则 竭心 端尿 端屎 端然 端饭 端菜 竞秀 竞租 竹帛 竹布 笑纹 符板 符记 笨鸡 笔心 等第 筋节 答拜 答理 答腔 策士 策谋 筵上 管保 管取 管见 管窥 箭杆 箱庭
  节瘤 篇什 笃厚 笃实 笃爱 笃行 筹思 籍籍 笼槛 粉黛 粥厂 粥棚 精日 精魂 糊嘴 糖房 粮栈 纠合 纠弹 纠众 约制 约契 约章 约见 约集 约炮 红橙 红盘 红通 纹银 纳尼 纳福 纳贡 纷披 素常 素皮 素筵
  纺轮 索带 索索 索解 细挑 结庐 结幕 结记 绝赞 绦带 给以 统独 统驭 统铺 丝缕 丝足 经撞 经圈 经世 绿盘 绿阴 网杓 网目 网模 缀合 缀字 缀文 绵力 绵远 紧挤 紧集 编次 缓聘 缓颊 纬圈 缝子 纵步
  纵摇 繁本 绕地 绕手 绕组 绕绕 绕腾 系囚 系放 继后 继武 继统 继轨 继配 续续 缠手 才然 纤屑 纤悉 纤度 罪疚 置辩 罚写 署方 罢论 罗口 罗圈 罗城 罗拉 罗拜 罗掘 罗纹 罗经 罗缎 羊栈 羊男 羔皮
  群飞 羽冠 羽林 羽球 翁姑 翅展 翔回 翘企 翘材 翘盼 翘棱 翘足 耀德 老兄 老境 考绩 耍钱 耕奴 耕畜 耦居 耳子 耳挖 聊且 聊备 聊叙 聘问 聚晤 聚议 声像 听断 听岔 肆行 肉盾 肥甘 肥田 肩膊 背倚
  背逆 胖次 脆脆 脉脉 脉门 脖领 脱孝 脱泥 脱略 腐旧 腕级 腮托 腰子 腰封 脚户 脚钱 脚轮 脚链 肠衣 腿号 膏血 胶泥 腻友 腻歪 胆肥 臂膊 臊气 脐装 临朝 临写 临演 自酌 自溺 自洽 臭弹 臭迹 至人
  至德 至当 至若 舀子 兴兵 兴师 兴荣 兴会 兴头 兴替 举用 举发 旧例 旧前 旧国 旧好 旧家 旧态 旧损 旧派 旧贯 旧游 旧都 旧故 舌面 舍人 舍弟 航邮 般游 舰岛 良伴 良吉 良善 良图 良材 良港 芝宇
  芝心 芬香 花掉 花会 花活 花石 苞粟 苦窑 茂亲 茶坊 茶房 茶叙 茶锈 草荐 草鸡 荒弃 荷重 菌肥 菌盖 菜牛 菜瓜 华靡 万邦 着劲 着法 着紧 葬埋 葵扇 蒙师 蒙皮 蒙馆 盖层 蓬心 蓬户 蓬散 蓬蓬 荫凉
  薄幸 薄明 薄晓 薄海 荐引 荐头 熏心 藉着 藏躲 药局 薮泽 苏生 蕴和 蕴结 兰交 兰室 兰玉 兰章 兰言 虎虎 处治 虚星 虚腕 虚谎 号手 号数 号旗 蛋品 蛛蛛 蛾眉 蜗行 融然 萤焰 虫类 蝇子 蝇虎 蜡台
  蛎黄 蚕种 蚕纸 蛮子 蛮悍 血亏 血凝 血田 血祭 血账 行栈 行脚 行船 衍伸 衣兜 衣甲 表字 表记 衰迈 袒衣 被墙 被指 裁兵 裁革 补报 裸骑 制热 制陶 复比 复听 复词 襟弟 襟素 衬页 西西 要图 要径
  要枢 要津 要著 要冲 要谎 要账 见访 见驾 规例 规勉 规正 规诲 视艺 亲睦 亲亲 亲炙 亲旧 观风 角口 角规 角尺 角弓 角抵 讨米 训释 记传 记工 许和 诉述 诈冒 诈晴 评理 评章 评骘 试乘 试液 该博
  该应 详梦 诱掖 诚服 诚朴 说帖 说定 调资 调挡 谐美 谐谈 谐称 谋食 谋计 谒访 谜儿 谦诚 讲筵 讲论 讲辞 谢候 谢病 谨上 谨订 识度 变工 变砖 豆菊 贝齿 负方 负电 财相 贫气 贫相 货包 贯气 贮热
  贮物 资俸 资敌 资浅 贼死 宾治 赐鉴 赐顾 赏鉴 贤劳 贤士 贤王 贱称 质难 账载 赞辞 走嘴 走子 走扇 走绳 走色 起扑 起粟 越席 赶羊 赶脚 足色 足赤 跟手 跟注 跨刀 路税 跳挡 踏月 身法 躬履 轨范
  军体 轴向 较然 较略 较著 载途 载道 载频 轻省 轻罪 辍业 辍耕 辈儿 轮牧 轮种 轮箍 辑睦 舆地 转筋 转纽 办罪 辞格 迂见 迂论 迎火 近顷 迫供 迫促 迫临 迷误 追荐 逃废 逆心 透信 逗情 这咱 通彻
  连宵 逸尘 逸散 逸民 逸群 逼和 运数 运脚 遍身 过刊 过房 道牙 达致 远劳 远因 适格 遭瘟 遗妻 遗蜕 遗男 避署 边厢 边鄙 边庭 邦硬 邪财 郭城 乡戚 乡曲 乡贯 鄙贱 邻睦 酌予 酌加 酌夺 酌收 酌核
  酌减 酌献 酌裁 酌议 酌办 酌酒 配伍 酒帘 酒枣 酒筵 酒筹 酪饼 酬偿 酬和 酬赏 酬载 醒豁 医官 释卷 释读 重光 重望 重楼 重者 量腹 金改 金兰 银保 锋钢 铺保 铺家 铺户 铺捐 铺衍 铺放 铺首 钢箭
  钱钞 错杂 表冠 锅盔 镇区 镇山 旋木 链轨 铁子 铁杖 铸铜 钻劲 钻压 门吸 门墩 闭域 闲口 间壁 间苗 阁僚 阁议 关征 关栈 防杜 防核 防闲 阻尼 阿兄 阿家 阿弟 阿乡 附栏 附点 阴司 阴燃 陈奏 陆基
  陆架 陆坡 陆贝 阳炎 阳沟 阶位 隔山 随信 隐潭 隐燃 隐袭 隐饰 隐显 雀子 雄兽 雄长 雄体 雅什 雅爱 雅教 雅故 雅玩 雅相 雅驯 集拢 集注 隽品 隽拔 隽敏 隽材 双刃 双套 双误 杂件 杂店 杂戏 杂配
  鸡冻 雨蚀 雪克 雪板 云石 零族 零日 雷轰 电告 震中 震耳 震觉 雾幔 露袒 灵快 灵利 灵醒 灵泛 青工 非分 非党 面友 靶船 鞋帮 鞋拔 音栓 音耗 顶冒 顶拜 顶杆 顶缸 顶阀 顷者 顺潮 顺稿 领诺 头挡
  头款 颜厚 显晦 风圈 风成 风泼 飘举 食人 食俸 食法 食玩 食禄 食顷 饭替 饺饵 饵敌 饵线 馆宾 饶沃 马子 马衔 驯扰 驻波 驾培 驾艇 驶流 骚味 骚情 骚瑞 驱役 惊急 惊错 惊飞 惊马 脏煤 鱼夫 鸣鸟
  卤田 丽实 丽辞 丽魄 麦秋 麻力 黏儿 黑帖 黑特 默志 齿更 龙妹 龙洞 龙利 龟友 姑姥姥 姨姥姥 隆胸 飞叶子 零号 风流债 风流韵事 钓凯子 高贵鸡 高逼格 分桃 孔雀女 下体 下身 丰乳 双乳 事业线 二货
  二愣子 偷腥 发好人卡 后庭 吸奶器 嗨药 爆乳 活好 拉大条 掰弯 掰直 搓板 搞基 撇大条 撇条 男色 私处 胯下物 胸乳 胸推 胸甲 督进去 草泥马 我勒个去 傻白甜 恐龙妹 通乳 逗逼 逗比 袭胸 拿一血 缩胸
  生殖器 开房间 开口成脏 有一腿 烟花债 膝袒 饿莩载道 饿殍载道 母汤 然并卵 潮男 炮儿局 海扁 蛇精病 白烂 带赛 蹲苦窑 虐恋 胡搞 几进宫 二进宫 茅房 神经衰弱 狂顶 鲁蛇 有木有 南波万 艾瑞巴蒂 喜大普奔
  十动然拒 人艰不拆 面基 键政 葡萄弹 爆头 同性爱 私情 地下情 偷情 策试 院试 府试 宿见 双规 第三者 觑机会 开门炮
`.trim().split(/\s+/));

const JUDGED_LEVEL = new Map<string, number>();
const KEPT_OUT = new Set<string>();
JUDGED.forEach((words, i) => {
  for (const entry of words.split(/\s+/)) {
    if (!entry) continue;
    const word = entry.replace('*', '');
    if (entry !== word) KEPT_OUT.add(word);
    JUDGED_LEVEL.set(word, i + 1);
  }
});
/** Reasons that only say how hard a word is; a judged word that ends up in another group gets the plain one of its group */
const DEGREE_REASONS = new Set(['everyday', 'daily-life', 'practical', 'general', 'abstract-but-transparent', 'known-idea-new-characters', 'demanding-concept', 'rare-characters', 'specific-term', 'specific-action']);
/** Names a learner actually trains: countries, big cities, languages, days and festivals */
const TRAINED_NAMES = new Set(['well-known-country', 'well-known-city', 'people-and-language', 'festival-or-day', 'country-or-capital', 'geography', 'chinese-place', 'name']);

/**
 * Judges one entry of the game dictionary by meaning. Pure: the same input always gives the same answer.
 * `level` and `reviewed` are only set for the words judged one by one; every other word just gets its group.
 */
export function semanticDifficulty(x: SemanticInput): SemanticDifficulty {
  const rules = judgeByRules(x);
  const level = JUDGED_LEVEL.get(x.word);
  if (NOT_TRAINED.has(x.word)) return { group: rules.group === 'beginner' ? 'intermediate' : rules.group, reason: DEGREE_REASONS.has(rules.reason) ? 'dated-or-narrow' : rules.reason, practice: false };
  if (level === undefined) return { group: rules.group, reason: rules.reason, practice: rules.practice };
  const group: SemanticDifficulty['group'] = level <= 3 ? 'beginner' : level <= 6 ? 'intermediate' : 'advanced';
  const reason = group !== rules.group && DEGREE_REASONS.has(rules.reason) ? (group === 'beginner' ? 'everyday' : group === 'intermediate' ? 'general' : 'demanding-concept') : rules.reason;
  const name = /^[A-Z]/.test(x.pinyin) && !x.isChengyu;
  const practice = !KEPT_OUT.has(x.word) && !COARSE.test(x.english) && (name ? level <= 4 && TRAINED_NAMES.has(rules.reason) : level < 9 || rules.practice);
  return { group, reason, practice, reviewed: true, level };
}
