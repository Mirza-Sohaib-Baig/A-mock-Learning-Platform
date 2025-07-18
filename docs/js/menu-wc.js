'use strict';

customElements.define('compodoc-menu', class extends HTMLElement {
    constructor() {
        super();
        this.isNormalMode = this.getAttribute('mode') === 'normal';
    }

    connectedCallback() {
        this.render(this.isNormalMode);
    }

    render(isNormalMode) {
        let tp = lithtml.html(`
        <nav>
            <ul class="list">
                <li class="title">
                    <a href="index.html" data-type="index-link">stellar-lms-backend documentation</a>
                </li>

                <li class="divider"></li>
                ${ isNormalMode ? `<div id="book-search-input" role="search"><input type="text" placeholder="Type to search"></div>` : '' }
                <li class="chapter">
                    <a data-type="chapter-link" href="index.html"><span class="icon ion-ios-home"></span>Getting started</a>
                    <ul class="links">
                        <li class="link">
                            <a href="overview.html" data-type="chapter-link">
                                <span class="icon ion-ios-keypad"></span>Overview
                            </a>
                        </li>
                        <li class="link">
                            <a href="index.html" data-type="chapter-link">
                                <span class="icon ion-ios-paper"></span>README
                            </a>
                        </li>
                                <li class="link">
                                    <a href="dependencies.html" data-type="chapter-link">
                                        <span class="icon ion-ios-list"></span>Dependencies
                                    </a>
                                </li>
                                <li class="link">
                                    <a href="properties.html" data-type="chapter-link">
                                        <span class="icon ion-ios-apps"></span>Properties
                                    </a>
                                </li>
                    </ul>
                </li>
                    <li class="chapter modules">
                        <a data-type="chapter-link" href="modules.html">
                            <div class="menu-toggler linked" data-bs-toggle="collapse" ${ isNormalMode ?
                                'data-bs-target="#modules-links"' : 'data-bs-target="#xs-modules-links"' }>
                                <span class="icon ion-ios-archive"></span>
                                <span class="link-name">Modules</span>
                                <span class="icon ion-ios-arrow-down"></span>
                            </div>
                        </a>
                        <ul class="links collapse " ${ isNormalMode ? 'id="modules-links"' : 'id="xs-modules-links"' }>
                            <li class="link">
                                <a href="modules/AppModule.html" data-type="entity-link" >AppModule</a>
                                    <li class="chapter inner">
                                        <div class="simple menu-toggler" data-bs-toggle="collapse" ${ isNormalMode ?
                                            'data-bs-target="#controllers-links-module-AppModule-469a9fbc2264028771f871dd86417455eb15bf56bec40236f84e38790bacb79d5d42100d5e70680caa31967602486b221a644df69db5e601cebf33992585096d"' : 'data-bs-target="#xs-controllers-links-module-AppModule-469a9fbc2264028771f871dd86417455eb15bf56bec40236f84e38790bacb79d5d42100d5e70680caa31967602486b221a644df69db5e601cebf33992585096d"' }>
                                            <span class="icon ion-md-swap"></span>
                                            <span>Controllers</span>
                                            <span class="icon ion-ios-arrow-down"></span>
                                        </div>
                                        <ul class="links collapse" ${ isNormalMode ? 'id="controllers-links-module-AppModule-469a9fbc2264028771f871dd86417455eb15bf56bec40236f84e38790bacb79d5d42100d5e70680caa31967602486b221a644df69db5e601cebf33992585096d"' :
                                            'id="xs-controllers-links-module-AppModule-469a9fbc2264028771f871dd86417455eb15bf56bec40236f84e38790bacb79d5d42100d5e70680caa31967602486b221a644df69db5e601cebf33992585096d"' }>
                                            <li class="link">
                                                <a href="controllers/AppController.html" data-type="entity-link" data-context="sub-entity" data-context-id="modules" >AppController</a>
                                            </li>
                                        </ul>
                                    </li>
                                <li class="chapter inner">
                                    <div class="simple menu-toggler" data-bs-toggle="collapse" ${ isNormalMode ?
                                        'data-bs-target="#injectables-links-module-AppModule-469a9fbc2264028771f871dd86417455eb15bf56bec40236f84e38790bacb79d5d42100d5e70680caa31967602486b221a644df69db5e601cebf33992585096d"' : 'data-bs-target="#xs-injectables-links-module-AppModule-469a9fbc2264028771f871dd86417455eb15bf56bec40236f84e38790bacb79d5d42100d5e70680caa31967602486b221a644df69db5e601cebf33992585096d"' }>
                                        <span class="icon ion-md-arrow-round-down"></span>
                                        <span>Injectables</span>
                                        <span class="icon ion-ios-arrow-down"></span>
                                    </div>
                                    <ul class="links collapse" ${ isNormalMode ? 'id="injectables-links-module-AppModule-469a9fbc2264028771f871dd86417455eb15bf56bec40236f84e38790bacb79d5d42100d5e70680caa31967602486b221a644df69db5e601cebf33992585096d"' :
                                        'id="xs-injectables-links-module-AppModule-469a9fbc2264028771f871dd86417455eb15bf56bec40236f84e38790bacb79d5d42100d5e70680caa31967602486b221a644df69db5e601cebf33992585096d"' }>
                                        <li class="link">
                                            <a href="injectables/AppService.html" data-type="entity-link" data-context="sub-entity" data-context-id="modules" >AppService</a>
                                        </li>
                                    </ul>
                                </li>
                            </li>
                            <li class="link">
                                <a href="modules/AuthModule.html" data-type="entity-link" >AuthModule</a>
                                    <li class="chapter inner">
                                        <div class="simple menu-toggler" data-bs-toggle="collapse" ${ isNormalMode ?
                                            'data-bs-target="#controllers-links-module-AuthModule-58c1967848e47bc343e0ce09963f7394c742039c7ae639a68b0fda8ac663d677612ac939165dabe5f3db994bcc003e6f039b458a2719df35830123ad1611c61c"' : 'data-bs-target="#xs-controllers-links-module-AuthModule-58c1967848e47bc343e0ce09963f7394c742039c7ae639a68b0fda8ac663d677612ac939165dabe5f3db994bcc003e6f039b458a2719df35830123ad1611c61c"' }>
                                            <span class="icon ion-md-swap"></span>
                                            <span>Controllers</span>
                                            <span class="icon ion-ios-arrow-down"></span>
                                        </div>
                                        <ul class="links collapse" ${ isNormalMode ? 'id="controllers-links-module-AuthModule-58c1967848e47bc343e0ce09963f7394c742039c7ae639a68b0fda8ac663d677612ac939165dabe5f3db994bcc003e6f039b458a2719df35830123ad1611c61c"' :
                                            'id="xs-controllers-links-module-AuthModule-58c1967848e47bc343e0ce09963f7394c742039c7ae639a68b0fda8ac663d677612ac939165dabe5f3db994bcc003e6f039b458a2719df35830123ad1611c61c"' }>
                                            <li class="link">
                                                <a href="controllers/AuthController.html" data-type="entity-link" data-context="sub-entity" data-context-id="modules" >AuthController</a>
                                            </li>
                                        </ul>
                                    </li>
                                <li class="chapter inner">
                                    <div class="simple menu-toggler" data-bs-toggle="collapse" ${ isNormalMode ?
                                        'data-bs-target="#injectables-links-module-AuthModule-58c1967848e47bc343e0ce09963f7394c742039c7ae639a68b0fda8ac663d677612ac939165dabe5f3db994bcc003e6f039b458a2719df35830123ad1611c61c"' : 'data-bs-target="#xs-injectables-links-module-AuthModule-58c1967848e47bc343e0ce09963f7394c742039c7ae639a68b0fda8ac663d677612ac939165dabe5f3db994bcc003e6f039b458a2719df35830123ad1611c61c"' }>
                                        <span class="icon ion-md-arrow-round-down"></span>
                                        <span>Injectables</span>
                                        <span class="icon ion-ios-arrow-down"></span>
                                    </div>
                                    <ul class="links collapse" ${ isNormalMode ? 'id="injectables-links-module-AuthModule-58c1967848e47bc343e0ce09963f7394c742039c7ae639a68b0fda8ac663d677612ac939165dabe5f3db994bcc003e6f039b458a2719df35830123ad1611c61c"' :
                                        'id="xs-injectables-links-module-AuthModule-58c1967848e47bc343e0ce09963f7394c742039c7ae639a68b0fda8ac663d677612ac939165dabe5f3db994bcc003e6f039b458a2719df35830123ad1611c61c"' }>
                                        <li class="link">
                                            <a href="injectables/AuthService.html" data-type="entity-link" data-context="sub-entity" data-context-id="modules" >AuthService</a>
                                        </li>
                                        <li class="link">
                                            <a href="injectables/JwtStrategy.html" data-type="entity-link" data-context="sub-entity" data-context-id="modules" >JwtStrategy</a>
                                        </li>
                                    </ul>
                                </li>
                            </li>
                            <li class="link">
                                <a href="modules/PermissionsModule.html" data-type="entity-link" >PermissionsModule</a>
                                    <li class="chapter inner">
                                        <div class="simple menu-toggler" data-bs-toggle="collapse" ${ isNormalMode ?
                                            'data-bs-target="#controllers-links-module-PermissionsModule-d087a6cf40351e3db6210cecaaa795d42345a1c352bedf38fb8c0b7e2dfbe9a715482f68b19cdbd5528223707e9c5a9124ede3f431fed8df0304ee652a5767b9"' : 'data-bs-target="#xs-controllers-links-module-PermissionsModule-d087a6cf40351e3db6210cecaaa795d42345a1c352bedf38fb8c0b7e2dfbe9a715482f68b19cdbd5528223707e9c5a9124ede3f431fed8df0304ee652a5767b9"' }>
                                            <span class="icon ion-md-swap"></span>
                                            <span>Controllers</span>
                                            <span class="icon ion-ios-arrow-down"></span>
                                        </div>
                                        <ul class="links collapse" ${ isNormalMode ? 'id="controllers-links-module-PermissionsModule-d087a6cf40351e3db6210cecaaa795d42345a1c352bedf38fb8c0b7e2dfbe9a715482f68b19cdbd5528223707e9c5a9124ede3f431fed8df0304ee652a5767b9"' :
                                            'id="xs-controllers-links-module-PermissionsModule-d087a6cf40351e3db6210cecaaa795d42345a1c352bedf38fb8c0b7e2dfbe9a715482f68b19cdbd5528223707e9c5a9124ede3f431fed8df0304ee652a5767b9"' }>
                                            <li class="link">
                                                <a href="controllers/PermissionsController.html" data-type="entity-link" data-context="sub-entity" data-context-id="modules" >PermissionsController</a>
                                            </li>
                                        </ul>
                                    </li>
                                <li class="chapter inner">
                                    <div class="simple menu-toggler" data-bs-toggle="collapse" ${ isNormalMode ?
                                        'data-bs-target="#injectables-links-module-PermissionsModule-d087a6cf40351e3db6210cecaaa795d42345a1c352bedf38fb8c0b7e2dfbe9a715482f68b19cdbd5528223707e9c5a9124ede3f431fed8df0304ee652a5767b9"' : 'data-bs-target="#xs-injectables-links-module-PermissionsModule-d087a6cf40351e3db6210cecaaa795d42345a1c352bedf38fb8c0b7e2dfbe9a715482f68b19cdbd5528223707e9c5a9124ede3f431fed8df0304ee652a5767b9"' }>
                                        <span class="icon ion-md-arrow-round-down"></span>
                                        <span>Injectables</span>
                                        <span class="icon ion-ios-arrow-down"></span>
                                    </div>
                                    <ul class="links collapse" ${ isNormalMode ? 'id="injectables-links-module-PermissionsModule-d087a6cf40351e3db6210cecaaa795d42345a1c352bedf38fb8c0b7e2dfbe9a715482f68b19cdbd5528223707e9c5a9124ede3f431fed8df0304ee652a5767b9"' :
                                        'id="xs-injectables-links-module-PermissionsModule-d087a6cf40351e3db6210cecaaa795d42345a1c352bedf38fb8c0b7e2dfbe9a715482f68b19cdbd5528223707e9c5a9124ede3f431fed8df0304ee652a5767b9"' }>
                                        <li class="link">
                                            <a href="injectables/PermissionsService.html" data-type="entity-link" data-context="sub-entity" data-context-id="modules" >PermissionsService</a>
                                        </li>
                                    </ul>
                                </li>
                            </li>
                            <li class="link">
                                <a href="modules/RolesModule.html" data-type="entity-link" >RolesModule</a>
                                    <li class="chapter inner">
                                        <div class="simple menu-toggler" data-bs-toggle="collapse" ${ isNormalMode ?
                                            'data-bs-target="#controllers-links-module-RolesModule-82fe1c1e58e3415d90d7fe3eb52b95af0dc77a407c29349f0137aa8821817a3fe041792e13db5f9a075e948c6f9c8e8ffcb7220597c1873e6d1f72bf48651f71"' : 'data-bs-target="#xs-controllers-links-module-RolesModule-82fe1c1e58e3415d90d7fe3eb52b95af0dc77a407c29349f0137aa8821817a3fe041792e13db5f9a075e948c6f9c8e8ffcb7220597c1873e6d1f72bf48651f71"' }>
                                            <span class="icon ion-md-swap"></span>
                                            <span>Controllers</span>
                                            <span class="icon ion-ios-arrow-down"></span>
                                        </div>
                                        <ul class="links collapse" ${ isNormalMode ? 'id="controllers-links-module-RolesModule-82fe1c1e58e3415d90d7fe3eb52b95af0dc77a407c29349f0137aa8821817a3fe041792e13db5f9a075e948c6f9c8e8ffcb7220597c1873e6d1f72bf48651f71"' :
                                            'id="xs-controllers-links-module-RolesModule-82fe1c1e58e3415d90d7fe3eb52b95af0dc77a407c29349f0137aa8821817a3fe041792e13db5f9a075e948c6f9c8e8ffcb7220597c1873e6d1f72bf48651f71"' }>
                                            <li class="link">
                                                <a href="controllers/RolesController.html" data-type="entity-link" data-context="sub-entity" data-context-id="modules" >RolesController</a>
                                            </li>
                                        </ul>
                                    </li>
                                <li class="chapter inner">
                                    <div class="simple menu-toggler" data-bs-toggle="collapse" ${ isNormalMode ?
                                        'data-bs-target="#injectables-links-module-RolesModule-82fe1c1e58e3415d90d7fe3eb52b95af0dc77a407c29349f0137aa8821817a3fe041792e13db5f9a075e948c6f9c8e8ffcb7220597c1873e6d1f72bf48651f71"' : 'data-bs-target="#xs-injectables-links-module-RolesModule-82fe1c1e58e3415d90d7fe3eb52b95af0dc77a407c29349f0137aa8821817a3fe041792e13db5f9a075e948c6f9c8e8ffcb7220597c1873e6d1f72bf48651f71"' }>
                                        <span class="icon ion-md-arrow-round-down"></span>
                                        <span>Injectables</span>
                                        <span class="icon ion-ios-arrow-down"></span>
                                    </div>
                                    <ul class="links collapse" ${ isNormalMode ? 'id="injectables-links-module-RolesModule-82fe1c1e58e3415d90d7fe3eb52b95af0dc77a407c29349f0137aa8821817a3fe041792e13db5f9a075e948c6f9c8e8ffcb7220597c1873e6d1f72bf48651f71"' :
                                        'id="xs-injectables-links-module-RolesModule-82fe1c1e58e3415d90d7fe3eb52b95af0dc77a407c29349f0137aa8821817a3fe041792e13db5f9a075e948c6f9c8e8ffcb7220597c1873e6d1f72bf48651f71"' }>
                                        <li class="link">
                                            <a href="injectables/RolesService.html" data-type="entity-link" data-context="sub-entity" data-context-id="modules" >RolesService</a>
                                        </li>
                                    </ul>
                                </li>
                            </li>
                            <li class="link">
                                <a href="modules/UsersModule.html" data-type="entity-link" >UsersModule</a>
                                    <li class="chapter inner">
                                        <div class="simple menu-toggler" data-bs-toggle="collapse" ${ isNormalMode ?
                                            'data-bs-target="#controllers-links-module-UsersModule-ec5b799671143675babe2641ddf9ad21856912bc4866870f7c120ea7f415a7597bf91c15002df3da600dbf3f5f2334ad77fe1fb3ff4cce180ba06bab458b1702"' : 'data-bs-target="#xs-controllers-links-module-UsersModule-ec5b799671143675babe2641ddf9ad21856912bc4866870f7c120ea7f415a7597bf91c15002df3da600dbf3f5f2334ad77fe1fb3ff4cce180ba06bab458b1702"' }>
                                            <span class="icon ion-md-swap"></span>
                                            <span>Controllers</span>
                                            <span class="icon ion-ios-arrow-down"></span>
                                        </div>
                                        <ul class="links collapse" ${ isNormalMode ? 'id="controllers-links-module-UsersModule-ec5b799671143675babe2641ddf9ad21856912bc4866870f7c120ea7f415a7597bf91c15002df3da600dbf3f5f2334ad77fe1fb3ff4cce180ba06bab458b1702"' :
                                            'id="xs-controllers-links-module-UsersModule-ec5b799671143675babe2641ddf9ad21856912bc4866870f7c120ea7f415a7597bf91c15002df3da600dbf3f5f2334ad77fe1fb3ff4cce180ba06bab458b1702"' }>
                                            <li class="link">
                                                <a href="controllers/UsersController.html" data-type="entity-link" data-context="sub-entity" data-context-id="modules" >UsersController</a>
                                            </li>
                                        </ul>
                                    </li>
                                <li class="chapter inner">
                                    <div class="simple menu-toggler" data-bs-toggle="collapse" ${ isNormalMode ?
                                        'data-bs-target="#injectables-links-module-UsersModule-ec5b799671143675babe2641ddf9ad21856912bc4866870f7c120ea7f415a7597bf91c15002df3da600dbf3f5f2334ad77fe1fb3ff4cce180ba06bab458b1702"' : 'data-bs-target="#xs-injectables-links-module-UsersModule-ec5b799671143675babe2641ddf9ad21856912bc4866870f7c120ea7f415a7597bf91c15002df3da600dbf3f5f2334ad77fe1fb3ff4cce180ba06bab458b1702"' }>
                                        <span class="icon ion-md-arrow-round-down"></span>
                                        <span>Injectables</span>
                                        <span class="icon ion-ios-arrow-down"></span>
                                    </div>
                                    <ul class="links collapse" ${ isNormalMode ? 'id="injectables-links-module-UsersModule-ec5b799671143675babe2641ddf9ad21856912bc4866870f7c120ea7f415a7597bf91c15002df3da600dbf3f5f2334ad77fe1fb3ff4cce180ba06bab458b1702"' :
                                        'id="xs-injectables-links-module-UsersModule-ec5b799671143675babe2641ddf9ad21856912bc4866870f7c120ea7f415a7597bf91c15002df3da600dbf3f5f2334ad77fe1fb3ff4cce180ba06bab458b1702"' }>
                                        <li class="link">
                                            <a href="injectables/UsersService.html" data-type="entity-link" data-context="sub-entity" data-context-id="modules" >UsersService</a>
                                        </li>
                                    </ul>
                                </li>
                            </li>
                </ul>
                </li>
                        <li class="chapter">
                            <div class="simple menu-toggler" data-bs-toggle="collapse" ${ isNormalMode ? 'data-bs-target="#controllers-links"' :
                                'data-bs-target="#xs-controllers-links"' }>
                                <span class="icon ion-md-swap"></span>
                                <span>Controllers</span>
                                <span class="icon ion-ios-arrow-down"></span>
                            </div>
                            <ul class="links collapse " ${ isNormalMode ? 'id="controllers-links"' : 'id="xs-controllers-links"' }>
                                <li class="link">
                                    <a href="controllers/AppController.html" data-type="entity-link" >AppController</a>
                                </li>
                                <li class="link">
                                    <a href="controllers/AuthController.html" data-type="entity-link" >AuthController</a>
                                </li>
                                <li class="link">
                                    <a href="controllers/PermissionsController.html" data-type="entity-link" >PermissionsController</a>
                                </li>
                                <li class="link">
                                    <a href="controllers/RolesController.html" data-type="entity-link" >RolesController</a>
                                </li>
                                <li class="link">
                                    <a href="controllers/UsersController.html" data-type="entity-link" >UsersController</a>
                                </li>
                            </ul>
                        </li>
                        <li class="chapter">
                            <div class="simple menu-toggler" data-bs-toggle="collapse" ${ isNormalMode ? 'data-bs-target="#entities-links"' :
                                'data-bs-target="#xs-entities-links"' }>
                                <span class="icon ion-ios-apps"></span>
                                <span>Entities</span>
                                <span class="icon ion-ios-arrow-down"></span>
                            </div>
                            <ul class="links collapse " ${ isNormalMode ? 'id="entities-links"' : 'id="xs-entities-links"' }>
                                <li class="link">
                                    <a href="entities/AccessLevel.html" data-type="entity-link" >AccessLevel</a>
                                </li>
                                <li class="link">
                                    <a href="entities/Assignment.html" data-type="entity-link" >Assignment</a>
                                </li>
                                <li class="link">
                                    <a href="entities/AssignmentInstance.html" data-type="entity-link" >AssignmentInstance</a>
                                </li>
                                <li class="link">
                                    <a href="entities/Certification.html" data-type="entity-link" >Certification</a>
                                </li>
                                <li class="link">
                                    <a href="entities/CertificationInstance.html" data-type="entity-link" >CertificationInstance</a>
                                </li>
                                <li class="link">
                                    <a href="entities/Course.html" data-type="entity-link" >Course</a>
                                </li>
                                <li class="link">
                                    <a href="entities/CourseComments.html" data-type="entity-link" >CourseComments</a>
                                </li>
                                <li class="link">
                                    <a href="entities/CourseProgress.html" data-type="entity-link" >CourseProgress</a>
                                </li>
                                <li class="link">
                                    <a href="entities/DrizzleMigrations.html" data-type="entity-link" >DrizzleMigrations</a>
                                </li>
                                <li class="link">
                                    <a href="entities/Folder.html" data-type="entity-link" >Folder</a>
                                </li>
                                <li class="link">
                                    <a href="entities/FolderContent.html" data-type="entity-link" >FolderContent</a>
                                </li>
                                <li class="link">
                                    <a href="entities/IdMappings.html" data-type="entity-link" >IdMappings</a>
                                </li>
                                <li class="link">
                                    <a href="entities/LmsUser.html" data-type="entity-link" >LmsUser</a>
                                </li>
                                <li class="link">
                                    <a href="entities/Organization.html" data-type="entity-link" >Organization</a>
                                </li>
                                <li class="link">
                                    <a href="entities/PendingSubscription.html" data-type="entity-link" >PendingSubscription</a>
                                </li>
                                <li class="link">
                                    <a href="entities/Permission.html" data-type="entity-link" >Permission</a>
                                </li>
                                <li class="link">
                                    <a href="entities/ProcessedStripeEvents.html" data-type="entity-link" >ProcessedStripeEvents</a>
                                </li>
                                <li class="link">
                                    <a href="entities/Quiz.html" data-type="entity-link" >Quiz</a>
                                </li>
                                <li class="link">
                                    <a href="entities/QuizInstance.html" data-type="entity-link" >QuizInstance</a>
                                </li>
                                <li class="link">
                                    <a href="entities/Resource.html" data-type="entity-link" >Resource</a>
                                </li>
                                <li class="link">
                                    <a href="entities/ResourceAccess.html" data-type="entity-link" >ResourceAccess</a>
                                </li>
                                <li class="link">
                                    <a href="entities/ResourceDownloads.html" data-type="entity-link" >ResourceDownloads</a>
                                </li>
                                <li class="link">
                                    <a href="entities/Role.html" data-type="entity-link" >Role</a>
                                </li>
                                <li class="link">
                                    <a href="entities/Subscription.html" data-type="entity-link" >Subscription</a>
                                </li>
                                <li class="link">
                                    <a href="entities/Topic.html" data-type="entity-link" >Topic</a>
                                </li>
                                <li class="link">
                                    <a href="entities/User.html" data-type="entity-link" >User</a>
                                </li>
                                <li class="link">
                                    <a href="entities/UserCertification.html" data-type="entity-link" >UserCertification</a>
                                </li>
                                <li class="link">
                                    <a href="entities/UserFolder.html" data-type="entity-link" >UserFolder</a>
                                </li>
                                <li class="link">
                                    <a href="entities/UserOrg.html" data-type="entity-link" >UserOrg</a>
                                </li>
                            </ul>
                        </li>
                    <li class="chapter">
                        <div class="simple menu-toggler" data-bs-toggle="collapse" ${ isNormalMode ? 'data-bs-target="#classes-links"' :
                            'data-bs-target="#xs-classes-links"' }>
                            <span class="icon ion-ios-paper"></span>
                            <span>Classes</span>
                            <span class="icon ion-ios-arrow-down"></span>
                        </div>
                        <ul class="links collapse " ${ isNormalMode ? 'id="classes-links"' : 'id="xs-classes-links"' }>
                            <li class="link">
                                <a href="classes/AccessLevel.html" data-type="entity-link" >AccessLevel</a>
                            </li>
                            <li class="link">
                                <a href="classes/Assignment.html" data-type="entity-link" >Assignment</a>
                            </li>
                            <li class="link">
                                <a href="classes/AssignmentInstance.html" data-type="entity-link" >AssignmentInstance</a>
                            </li>
                            <li class="link">
                                <a href="classes/Certification.html" data-type="entity-link" >Certification</a>
                            </li>
                            <li class="link">
                                <a href="classes/CertificationInstance.html" data-type="entity-link" >CertificationInstance</a>
                            </li>
                            <li class="link">
                                <a href="classes/Course.html" data-type="entity-link" >Course</a>
                            </li>
                            <li class="link">
                                <a href="classes/CourseComments.html" data-type="entity-link" >CourseComments</a>
                            </li>
                            <li class="link">
                                <a href="classes/CourseProgress.html" data-type="entity-link" >CourseProgress</a>
                            </li>
                            <li class="link">
                                <a href="classes/CreatePermissionDto.html" data-type="entity-link" >CreatePermissionDto</a>
                            </li>
                            <li class="link">
                                <a href="classes/CreateRoleDto.html" data-type="entity-link" >CreateRoleDto</a>
                            </li>
                            <li class="link">
                                <a href="classes/CreateUserDto.html" data-type="entity-link" >CreateUserDto</a>
                            </li>
                            <li class="link">
                                <a href="classes/DrizzleMigrations.html" data-type="entity-link" >DrizzleMigrations</a>
                            </li>
                            <li class="link">
                                <a href="classes/FixRolePermissionRelation1752764032210.html" data-type="entity-link" >FixRolePermissionRelation1752764032210</a>
                            </li>
                            <li class="link">
                                <a href="classes/Folder.html" data-type="entity-link" >Folder</a>
                            </li>
                            <li class="link">
                                <a href="classes/FolderContent.html" data-type="entity-link" >FolderContent</a>
                            </li>
                            <li class="link">
                                <a href="classes/GlobalExceptionFilter.html" data-type="entity-link" >GlobalExceptionFilter</a>
                            </li>
                            <li class="link">
                                <a href="classes/IdMappings.html" data-type="entity-link" >IdMappings</a>
                            </li>
                            <li class="link">
                                <a href="classes/LmsUser.html" data-type="entity-link" >LmsUser</a>
                            </li>
                            <li class="link">
                                <a href="classes/LoginDto.html" data-type="entity-link" >LoginDto</a>
                            </li>
                            <li class="link">
                                <a href="classes/LoginResponseDto.html" data-type="entity-link" >LoginResponseDto</a>
                            </li>
                            <li class="link">
                                <a href="classes/Organization.html" data-type="entity-link" >Organization</a>
                            </li>
                            <li class="link">
                                <a href="classes/PendingSubscription.html" data-type="entity-link" >PendingSubscription</a>
                            </li>
                            <li class="link">
                                <a href="classes/ProcessedStripeEvents.html" data-type="entity-link" >ProcessedStripeEvents</a>
                            </li>
                            <li class="link">
                                <a href="classes/Quiz.html" data-type="entity-link" >Quiz</a>
                            </li>
                            <li class="link">
                                <a href="classes/QuizInstance.html" data-type="entity-link" >QuizInstance</a>
                            </li>
                            <li class="link">
                                <a href="classes/Resource.html" data-type="entity-link" >Resource</a>
                            </li>
                            <li class="link">
                                <a href="classes/ResourceAccess.html" data-type="entity-link" >ResourceAccess</a>
                            </li>
                            <li class="link">
                                <a href="classes/ResourceDownloads.html" data-type="entity-link" >ResourceDownloads</a>
                            </li>
                            <li class="link">
                                <a href="classes/Subscription.html" data-type="entity-link" >Subscription</a>
                            </li>
                            <li class="link">
                                <a href="classes/Topic.html" data-type="entity-link" >Topic</a>
                            </li>
                            <li class="link">
                                <a href="classes/UpdatePermissionDto.html" data-type="entity-link" >UpdatePermissionDto</a>
                            </li>
                            <li class="link">
                                <a href="classes/UpdateRoleDto.html" data-type="entity-link" >UpdateRoleDto</a>
                            </li>
                            <li class="link">
                                <a href="classes/UpdateUserDto.html" data-type="entity-link" >UpdateUserDto</a>
                            </li>
                            <li class="link">
                                <a href="classes/UserCertification.html" data-type="entity-link" >UserCertification</a>
                            </li>
                            <li class="link">
                                <a href="classes/UserFolder.html" data-type="entity-link" >UserFolder</a>
                            </li>
                            <li class="link">
                                <a href="classes/UserOrg.html" data-type="entity-link" >UserOrg</a>
                            </li>
                            <li class="link">
                                <a href="classes/UserRepository.html" data-type="entity-link" >UserRepository</a>
                            </li>
                        </ul>
                    </li>
                        <li class="chapter">
                            <div class="simple menu-toggler" data-bs-toggle="collapse" ${ isNormalMode ? 'data-bs-target="#injectables-links"' :
                                'data-bs-target="#xs-injectables-links"' }>
                                <span class="icon ion-md-arrow-round-down"></span>
                                <span>Injectables</span>
                                <span class="icon ion-ios-arrow-down"></span>
                            </div>
                            <ul class="links collapse " ${ isNormalMode ? 'id="injectables-links"' : 'id="xs-injectables-links"' }>
                                <li class="link">
                                    <a href="injectables/AppService.html" data-type="entity-link" >AppService</a>
                                </li>
                                <li class="link">
                                    <a href="injectables/AuthService.html" data-type="entity-link" >AuthService</a>
                                </li>
                                <li class="link">
                                    <a href="injectables/GoogleStrategy.html" data-type="entity-link" >GoogleStrategy</a>
                                </li>
                                <li class="link">
                                    <a href="injectables/JwtAuthGuard.html" data-type="entity-link" >JwtAuthGuard</a>
                                </li>
                                <li class="link">
                                    <a href="injectables/JwtStrategy.html" data-type="entity-link" >JwtStrategy</a>
                                </li>
                                <li class="link">
                                    <a href="injectables/LoggingInterceptor.html" data-type="entity-link" >LoggingInterceptor</a>
                                </li>
                                <li class="link">
                                    <a href="injectables/PermissionsService.html" data-type="entity-link" >PermissionsService</a>
                                </li>
                                <li class="link">
                                    <a href="injectables/ResponseInterceptor.html" data-type="entity-link" >ResponseInterceptor</a>
                                </li>
                                <li class="link">
                                    <a href="injectables/RolesService.html" data-type="entity-link" >RolesService</a>
                                </li>
                                <li class="link">
                                    <a href="injectables/UsersService.html" data-type="entity-link" >UsersService</a>
                                </li>
                            </ul>
                        </li>
                    <li class="chapter">
                        <div class="simple menu-toggler" data-bs-toggle="collapse" ${ isNormalMode ? 'data-bs-target="#guards-links"' :
                            'data-bs-target="#xs-guards-links"' }>
                            <span class="icon ion-ios-lock"></span>
                            <span>Guards</span>
                            <span class="icon ion-ios-arrow-down"></span>
                        </div>
                        <ul class="links collapse " ${ isNormalMode ? 'id="guards-links"' : 'id="xs-guards-links"' }>
                            <li class="link">
                                <a href="guards/RolesGuard.html" data-type="entity-link" >RolesGuard</a>
                            </li>
                        </ul>
                    </li>
                    <li class="chapter">
                        <div class="simple menu-toggler" data-bs-toggle="collapse" ${ isNormalMode ? 'data-bs-target="#miscellaneous-links"'
                            : 'data-bs-target="#xs-miscellaneous-links"' }>
                            <span class="icon ion-ios-cube"></span>
                            <span>Miscellaneous</span>
                            <span class="icon ion-ios-arrow-down"></span>
                        </div>
                        <ul class="links collapse " ${ isNormalMode ? 'id="miscellaneous-links"' : 'id="xs-miscellaneous-links"' }>
                            <li class="link">
                                <a href="miscellaneous/enumerations.html" data-type="entity-link">Enums</a>
                            </li>
                            <li class="link">
                                <a href="miscellaneous/functions.html" data-type="entity-link">Functions</a>
                            </li>
                            <li class="link">
                                <a href="miscellaneous/variables.html" data-type="entity-link">Variables</a>
                            </li>
                        </ul>
                    </li>
                    <li class="chapter">
                        <a data-type="chapter-link" href="coverage.html"><span class="icon ion-ios-stats"></span>Documentation coverage</a>
                    </li>
                    <li class="divider"></li>
                    <li class="copyright">
                        Documentation generated using <a href="https://compodoc.app/" target="_blank" rel="noopener noreferrer">
                            <img data-src="images/compodoc-vectorise.png" class="img-responsive" data-type="compodoc-logo">
                        </a>
                    </li>
            </ul>
        </nav>
        `);
        this.innerHTML = tp.strings;
    }
});