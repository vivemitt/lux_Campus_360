import '@servicenow/sdk/global'

declare global {
    namespace Now {
        namespace Internal {
            interface Keys extends KeysRegistry {
                explicit: {
                    'aiux-color-swatch|campus-360-experience': {
                        table: 'sys_aix_color_swatch'
                        id: '871366d05d2bd1b22635aa2f42202f64'
                    }
                    'aiux-experience-page-rel|x-vmk-campus-360-e-home-page': {
                        table: 'sys_aix_experience_page_rel'
                        id: 'da9657382061d83e24648da93870dec0'
                    }
                    'aiux-experience-page-rel|x-vmk-campus-360-e-incidents-page': {
                        table: 'sys_aix_experience_page_rel'
                        id: '20e71343b251b34bc53e565ebd97efac'
                        deleted: true
                    }
                    'aiux-experience-prop|appHeadCss': {
                        table: 'sys_aix_experience_properties'
                        id: '4d18d8423e35a80c8402f987c1e9d585'
                    }
                    'aiux-experience-prop|appPlatform': {
                        table: 'sys_aix_experience_properties'
                        id: 'd7ea7345f0019b42d5d12ce51ed30e7b'
                    }
                    'aiux-experience-prop|appTailwindCss': {
                        table: 'sys_aix_experience_properties'
                        id: 'ba0790bd9eb3f5a8963d9fe0a2e99af8'
                    }
                    'aiux-experience|campus-360-experience': {
                        table: 'sys_aix_experience'
                        id: 'a55ff50516057c3392d92d1613933e5b'
                    }
                    'aiux-layout-widget|lifecycle': {
                        table: 'sys_aix_widget'
                        id: '30cc6f357d350178a0a5464886c6d17c'
                    }
                    'aiux-page-widget|x-vmk-campus-360-e-home-page': {
                        table: 'sys_aix_widget'
                        id: '71a1b5f64cff21232a4f90f04a5f0c48'
                    }
                    'aiux-page-widget|x-vmk-campus-360-e-incidents-page': {
                        table: 'sys_aix_widget'
                        id: '565ac7e5fa4157adbbb17fbf106aa50c'
                        deleted: true
                    }
                    'aiux-page|x-vmk-campus-360-e-home-page': {
                        table: 'sys_aix_page'
                        id: '52d1b3ed3e64f706759473d127db93f9'
                    }
                    'aiux-page|x-vmk-campus-360-e-incidents-page': {
                        table: 'sys_aix_page'
                        id: '22259d11a2e5f289d8ab4d00e92054cb'
                        deleted: true
                    }
                    'aiux-project|x_vmk_campus_360_e_campus_360_experience': {
                        table: 'sys_aix_project'
                        id: '40b685793d686230289693e85cacf9bc'
                    }
                    'aiux-theme|campus-360-experience': {
                        table: 'sys_aix_theme'
                        id: '57f799fa9983eca9706b4b2d6e900b56'
                    }
                    'aiux-widget|aiux-hello-world': {
                        table: 'sys_aix_widget'
                        id: '75c7ef59cfe8474bea7f2926ef2bc9e0'
                        deleted: true
                    }
                    'aiux-widget|aiux-studio-preview': {
                        table: 'sys_aix_widget'
                        id: '90fda61d671059e36d553361842c5e1a'
                    }
                    bom_json: {
                        table: 'sys_module'
                        id: '46095f40283348b59e86a82f6b05832d'
                    }
                    package_json: {
                        table: 'sys_module'
                        id: '09ffbc8398e243b9987268ef371d85f0'
                    }
                    'sys-analytics-app|campus-360-experience': {
                        table: 'sys_analytics_app'
                        id: '0361ccd3684df3c7e34dce4869d2a8c3'
                    }
                }
                composite: [
                    {
                        table: 'sn_glider_source_artifact_m2m'
                        id: 'ed8e6ed58ad64f38acc39215206df33f'
                        key: {
                            application_file: '40b685793d686230289693e85cacf9bc'
                            source_artifact: 'fecb608784474cbaa429cd08964ecaea'
                        }
                    },
                    {
                        table: 'sn_glider_source_artifact'
                        id: 'fecb608784474cbaa429cd08964ecaea'
                        key: {
                            name: 'aiux-source 40b685793d686230289693e85cacf9bc'
                        }
                    },
                ]
            }
        }
    }
}
